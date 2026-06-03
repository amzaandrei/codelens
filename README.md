# CodeLens

AI-powered code analysis tool built on the **Model Context Protocol (MCP)**.

Paste any code snippet and get an instant, structured analysis powered by a custom MCP server and Claude claude-sonnet-4-6.

![CodeLens screenshot](docs/screenshot.png)

## How it works

```
┌─────────────────┐     SSE stream      ┌──────────────────┐
│   Next.js web   │ ──────────────────► │   Browser UI     │
│   (MCP client)  │                     │  (React + SSE)   │
└────────┬────────┘                     └──────────────────┘
         │  stdio
         ▼
┌─────────────────┐     tool calls      ┌──────────────────┐
│  CodeLens MCP   │ ◄────────────────── │  Claude claude-sonnet-4-6  │
│     Server      │                     │  (Anthropic API) │
└─────────────────┘                     └──────────────────┘
```

1. The user submits code from the browser
2. The Next.js API route starts the MCP server as a subprocess
3. It fetches available tools and forwards them to Claude via the Anthropic API
4. Claude decides which MCP tools to call (`analyze_complexity`, `detect_code_smells`, `extract_structure`)
5. Results stream back to the browser in real time via SSE

## MCP Server tools

| Tool | Description |
|------|-------------|
| `analyze_complexity` | LOC, function count, cyclomatic complexity estimate, max nesting depth |
| `detect_code_smells` | TODOs, debug statements, magic numbers, long functions, deep nesting — with a 0–100 quality score |
| `extract_structure` | Imports, exports, function signatures, class and interface names |

## Stack

- **MCP server** — TypeScript, `@modelcontextprotocol/sdk`, runs over stdio
- **Web app** — Next.js 15, React 19, App Router
- **AI** — Anthropic SDK, Claude claude-sonnet-4-6, tool-use agentic loop
- **Streaming** — Server-Sent Events (SSE) for live UI updates

## Getting started

```bash
# 1. Clone
git clone https://github.com/your-username/codelens
cd codelens

# 2. Install & build the MCP server
npm run setup

# 3. Add your Anthropic API key
cp web/.env.local.example web/.env.local
# edit web/.env.local and set ANTHROPIC_API_KEY=sk-ant-...

# 4. Start the dev server
npm run dev
# → http://localhost:3000
```

## Project structure

```
codelens/
├── mcp-server/           # Custom MCP server (TypeScript)
│   └── src/
│       ├── index.ts      # Server entry point, tool registry
│       └── tools/
│           ├── analyzeComplexity.ts
│           ├── detectCodeSmells.ts
│           └── extractStructure.ts
└── web/                  # Next.js frontend
    └── src/
        ├── app/
        │   ├── page.tsx              # Main UI
        │   └── api/analyze/route.ts  # MCP client + Claude integration
        └── components/
            ├── CodeEditor.tsx
            ├── ToolCallPanel.tsx     # Live MCP tool call visualiser
            └── AnalysisResult.tsx
```
