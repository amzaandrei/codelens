"use client"

import { useRef, useState } from "react"
import { Search, Server, Sparkles, Play, Loader2, Trash2, FileCode2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ToolCallPanel } from "@/components/ToolCallPanel"
import { AnalysisResult } from "@/components/AnalysisResult"
import { CodeEditor } from "@/components/CodeEditor"
import { ThemeToggle } from "@/components/theme-toggle"

export type StreamEvent =
  | { type: "status"; message: string }
  | { type: "tools_loaded"; servers: string[]; tools: string[] }
  | { type: "tool_call"; tool: string; input: unknown }
  | { type: "tool_result"; tool: string; result: unknown }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; message: string }

const EXAMPLE_CODE = `import { useState, useEffect } from 'react';
import crypto from 'crypto';

// TODO: refactor this component
const API_KEY = "sk-live-abc123def456ghi789jkl012mno345";

function UserDashboard({ userId }: { userId: string }) {
  const [data, setData] = useState(null);
  const TIMEOUT = 5000;

  useEffect(() => {
    async function fetchData() {
      const query = \`SELECT * FROM users WHERE id = '\${userId}'\`;
      const res = await fetch('/api/users?token=' + API_KEY);
      const html = await res.text();
      document.getElementById('out').innerHTML = html;
      const sessionId = Math.random().toString(36).slice(2);
      const hash = crypto.createHash('md5').update(userId).digest('hex');
      console.log('loaded', query, sessionId, hash);
    }
    fetchData();
  }, [userId]);

  function processItems(items: any[]) {
    const result = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items[i].tags.length; j++) {
        if (items[i].tags[j].active) {
          result.push(eval(items[i].expr));
        }
      }
    }
    return result;
  }

  if (!data) return <div>Loading...</div>;
  return <div dangerouslySetInnerHTML={{ __html: data }} />;
}

export default UserDashboard;
`

export default function Home() {
  const [code, setCode] = useState(EXAMPLE_CODE)
  const [events, setEvents] = useState<StreamEvent[]>([])
  const [analysisText, setAnalysisText] = useState("")
  const [loading, setLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  async function runAnalysis() {
    if (!code.trim()) return

    setEvents([])
    setAnalysisText("")
    setLoading(true)
    abortRef.current = new AbortController()

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: abortRef.current.signal,
      })

      if (!res.ok || !res.body) {
        const msg = await res.text().catch(() => "Request failed")
        setEvents((prev) => [...prev, { type: "error", message: msg }])
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n\n")
        buffer = lines.pop() ?? ""

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue
          try {
            const event: StreamEvent = JSON.parse(line.slice(6))
            if (event.type === "text") {
              setAnalysisText((prev) => prev + event.text)
            } else {
              setEvents((prev) => [...prev, event])
            }
          } catch {
            /* ignore partial frames */
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setEvents((prev) => [...prev, { type: "error", message: String(err) }])
      }
    } finally {
      setLoading(false)
    }
  }

  const hasResults = analysisText !== "" || events.some((e) => e.type === "tool_result" || e.type === "error")

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 border-b px-6 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Search className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight">CodeLens</h1>
          <p className="text-xs text-muted-foreground">
            AI-powered analysis via Model Context Protocol
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 border-primary/40 text-primary">
            <Server className="h-3 w-3" /> 2 MCP Servers
          </Badge>
          <Badge variant="outline" className="gap-1.5 hidden sm:flex">
            <Sparkles className="h-3 w-3" /> Claude Sonnet 4.6
          </Badge>
          <ThemeToggle />
        </div>
      </header>

      {/* Body */}
      <div className={`grid min-h-0 flex-1 ${hasResults ? "lg:grid-cols-2" : "grid-cols-1"}`}>
        {/* Input panel */}
        <section className={`flex min-h-0 flex-col ${hasResults ? "border-b lg:border-b-0 lg:border-r" : ""}`}>
          <div className="flex items-center justify-between border-b px-5 py-3">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <FileCode2 className="h-3.5 w-3.5" /> Input code
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCode("")} disabled={loading}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCode(EXAMPLE_CODE)} disabled={loading}>
                Load example
              </Button>
              <Button size="sm" onClick={runAnalysis} disabled={loading || !code.trim()}>
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing…
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Analyze
                  </>
                )}
              </Button>
            </div>
          </div>
          <CodeEditor value={code} onChange={setCode} disabled={loading} />
        </section>

        {/* Results panel */}
        {hasResults && (
          <section className="flex min-h-0 flex-col">
            <div className="flex items-center gap-2 border-b px-5 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Analysis
              </span>
              {loading && (
                <span className="flex items-center gap-1.5 text-xs text-primary">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> live
                </span>
              )}
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
              <ToolCallPanel events={events} />
              {analysisText && <AnalysisResult text={analysisText} />}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
