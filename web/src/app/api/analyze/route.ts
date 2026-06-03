import Anthropic from "@anthropic-ai/sdk";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { NextRequest } from "next/server";
import path from "path";

export const runtime = "nodejs";
export const maxDuration = 60;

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

      let mcpClient: Client | null = null;

      try {
        // Boot the MCP server as a subprocess
        send({ type: "status", message: "Starting MCP server..." });

        const serverPath = path.resolve(
          process.cwd(),
          "../mcp-server/dist/index.js"
        );

        const transport = new StdioClientTransport({
          command: "node",
          args: [serverPath],
        });

        mcpClient = new Client({ name: "codelens-web", version: "1.0.0" }, {});
        await mcpClient.connect(transport);

        // Fetch available tools from the MCP server
        send({ type: "status", message: "Fetching tools from MCP server..." });
        const { tools: mcpTools } = await mcpClient.listTools();

        // Convert MCP tool definitions to Anthropic tool format
        const anthropicTools: Anthropic.Tool[] = mcpTools.map((t) => ({
          name: t.name,
          description: t.description ?? "",
          input_schema: t.inputSchema as Anthropic.Tool["input_schema"],
        }));

        send({
          type: "tools_loaded",
          tools: mcpTools.map((t) => t.name),
        });

        const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

        const messages: Anthropic.MessageParam[] = [
          {
            role: "user",
            content: `You are a code analyst. Use the available tools to thoroughly analyze the following code.
Call analyze_complexity, detect_code_smells, AND extract_structure — all three — then provide a comprehensive analysis with:
1. A quality score and what it means
2. Key metrics (LOC, functions, classes, complexity)
3. Issues found, grouped by severity
4. Top 3 actionable recommendations
5. Overall verdict

Here is the code to analyze:

\`\`\`
${code}
\`\`\``,
          },
        ];

        // Agentic loop: let Claude call tools until it's done
        while (true) {
          const response = await anthropic.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 4096,
            tools: anthropicTools,
            messages,
          });

          // Stream text content as it's decided
          for (const block of response.content) {
            if (block.type === "text") {
              send({ type: "text", text: block.text });
            }
          }

          if (response.stop_reason === "end_turn") break;

          if (response.stop_reason !== "tool_use") break;

          // Process tool calls via MCP server
          const toolUseBlocks = response.content.filter(
            (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
          );

          const toolResults: Anthropic.ToolResultBlockParam[] = [];

          for (const toolUse of toolUseBlocks) {
            send({
              type: "tool_call",
              tool: toolUse.name,
              input: toolUse.input,
            });

            const result = await mcpClient.callTool({
              name: toolUse.name,
              arguments: toolUse.input as Record<string, unknown>,
            });

            const resultText =
              result.content[0] && "text" in result.content[0]
                ? result.content[0].text
                : JSON.stringify(result.content);

            let parsedResult: unknown;
            try {
              parsedResult = JSON.parse(resultText as string);
            } catch {
              parsedResult = resultText;
            }

            send({
              type: "tool_result",
              tool: toolUse.name,
              result: parsedResult,
            });

            toolResults.push({
              type: "tool_result",
              tool_use_id: toolUse.id,
              content: resultText as string,
            });
          }

          // Feed tool results back to Claude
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
        await mcpClient?.close();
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
