#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { scanSecrets } from "./tools/scanSecrets.js";
import { detectVulnerabilities } from "./tools/detectVulnerabilities.js";
import { checkCrypto } from "./tools/checkCrypto.js";

const server = new Server(
  { name: "codelens-security-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "scan_secrets",
      description:
        "Scans code for hardcoded secrets: API keys, private keys, AWS keys, Slack tokens, JWTs, and credentials assigned to string literals.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to scan" },
        },
        required: ["code"],
      },
    },
    {
      name: "detect_vulnerabilities",
      description:
        "Detects injection-class vulnerabilities: eval/new Function code injection, shell command injection, SQL injection, and XSS sinks (innerHTML, dangerouslySetInnerHTML, document.write).",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to scan" },
        },
        required: ["code"],
      },
    },
    {
      name: "check_crypto",
      description:
        "Flags weak cryptography: MD5/SHA-1 hashes, insecure Math.random(), broken ciphers (DES/RC4), ECB mode, and hardcoded IVs/salts.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to scan" },
        },
        required: ["code"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const code = args!.code as string;

  switch (name) {
    case "scan_secrets":
      return { content: [{ type: "text", text: JSON.stringify(scanSecrets(code), null, 2) }] };
    case "detect_vulnerabilities":
      return {
        content: [{ type: "text", text: JSON.stringify(detectVulnerabilities(code), null, 2) }],
      };
    case "check_crypto":
      return { content: [{ type: "text", text: JSON.stringify(checkCrypto(code), null, 2) }] };
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
