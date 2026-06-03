#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { analyzeComplexity } from "./tools/analyzeComplexity.js";
import { detectCodeSmells } from "./tools/detectCodeSmells.js";
import { extractStructure } from "./tools/extractStructure.js";

const server = new Server(
  { name: "codelens-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "analyze_complexity",
      description:
        "Analyzes code complexity metrics: line count, function count, class count, max nesting depth, and average function length.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to analyze" },
          language: {
            type: "string",
            description: "Programming language (e.g. typescript, python, java)",
          },
        },
        required: ["code"],
      },
    },
    {
      name: "detect_code_smells",
      description:
        "Scans code for common code smells: TODO/FIXME comments, long functions, magic numbers, deeply nested blocks, and debug statements.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to analyze" },
        },
        required: ["code"],
      },
    },
    {
      name: "extract_structure",
      description:
        "Extracts the structural outline of code: imports, exported names, function signatures, and class definitions.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "Source code to analyze" },
        },
        required: ["code"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "analyze_complexity":
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              analyzeComplexity(
                args!.code as string,
                args!.language as string | undefined
              ),
              null,
              2
            ),
          },
        ],
      };

    case "detect_code_smells":
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(detectCodeSmells(args!.code as string), null, 2),
          },
        ],
      };

    case "extract_structure":
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(extractStructure(args!.code as string), null, 2),
          },
        ],
      };

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
