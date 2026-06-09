import Anthropic from "@anthropic-ai/sdk";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { NextRequest } from "next/server";
import path from "path";

export const runtime = "nodejs";
export const maxDuration = 60;

// Each entry is an independent MCP server. The route connects to all of them
// and merges their tools into one set that Claude can call — this is the
// "multi-server aggregation" the whole project is built to demonstrate.
const MCP_SERVERS = [
  { name: "analysis", entry: "../mcp-server/dist/index.js" },
  { name: "security", entry: "../mcp-server-security/dist/index.js" },
];

export async function POST(req: NextRequest) {
  const { code } = await req.json();

  if (!code || typeof code !== "string") {
    return new Response(JSON.stringify({ error: "code is required" }), { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      const clients: Client[] = [];
      // Maps each tool name to the MCP client that owns it, so a tool call
      // gets dispatched to the correct server.
      const toolToClient = new Map<string, Client>();
      const anthropicTools: Anthropic.Tool[] = [];
      const connectedServers: string[] = [];

      try {
        send({ type: "status", message: `Starting ${MCP_SERVERS.length} MCP servers...` });

        for (const server of MCP_SERVERS) {
          const transport = new StdioClientTransport({
            command: "node",
            args: [path.resolve(process.cwd(), server.entry)],
          });
          const client = new Client({ name: "codelens-web", version: "1.0.0" }, {});
          await client.connect(transport);
          clients.push(client);
          connectedServers.push(server.name);

          const { tools } = await client.listTools();
          for (const t of tools) {
            toolToClient.set(t.name, client);
            anthropicTools.push({
              name: t.name,
              description: t.description ?? "",
              input_schema: t.inputSchema as Anthropic.Tool["input_schema"],
            });
          }
        }

        send({
          type: "tools_loaded",
          servers: connectedServers,
          tools: anthropicTools.map((t) => t.name),
        });

        const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
        const toolNames = anthropicTools.map((t) => t.name).join(", ");

        const messages: Anthropic.MessageParam[] = [
          {
            role: "user",
            content: `You are a senior code reviewer with access to static-analysis tools served over MCP.
Use EVERY available tool (${toolNames}) on the code below, then write a structured review with:
1. An overall quality score and a security risk level
2. Key metrics (LOC, functions, classes, complexity)
3. Quality issues, grouped by severity
4. Security findings (hardcoded secrets, injection, weak crypto) with line numbers
5. Top 3 prioritized, actionable recommendations
6. Overall verdict

Here is the code to analyze:

\`\`\`
${code}
\`\`\``,
          },
        ];

        // Agentic loop: let Claude call tools across both servers until it's done.
        while (true) {
          const response = await anthropic.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 4096,
            tools: anthropicTools,
            messages,
          });

          for (const block of response.content) {
            if (block.type === "text") {
              send({ type: "text", text: block.text });
            }
          }

          if (response.stop_reason !== "tool_use") break;

          const toolUseBlocks = response.content.filter(
            (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
          );

          const toolResults: Anthropic.ToolResultBlockParam[] = [];

          for (const toolUse of toolUseBlocks) {
            send({ type: "tool_call", tool: toolUse.name, input: toolUse.input });

            const client = toolToClient.get(toolUse.name);
            if (!client) {
              const msg = `No MCP server provides tool "${toolUse.name}"`;
              send({ type: "tool_result", tool: toolUse.name, result: msg });
              toolResults.push({
                type: "tool_result",
                tool_use_id: toolUse.id,
                content: msg,
                is_error: true,
              });
              continue;
            }

            const result = await client.callTool({
              name: toolUse.name,
              arguments: toolUse.input as Record<string, unknown>,
            });

            const blocks = result.content as Array<{ type: string; text?: string }>;
            const firstBlock = blocks?.[0];
            const resultText =
              firstBlock && typeof firstBlock.text === "string"
                ? firstBlock.text
                : JSON.stringify(result.content);

            let parsedResult: unknown;
            try {
              parsedResult = JSON.parse(resultText);
            } catch {
              parsedResult = resultText;
            }

            send({ type: "tool_result", tool: toolUse.name, result: parsedResult });
            toolResults.push({
              type: "tool_result",
              tool_use_id: toolUse.id,
              content: resultText,
            });
          }

          messages.push({ role: "assistant", content: response.content });
          messages.push({ role: "user", content: toolResults });
        }

        send({ type: "done" });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Unknown error",
        });
      } finally {
        await Promise.allSettled(clients.map((c) => c.close()));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
