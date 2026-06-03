"use client";

import { useState, useRef } from "react";
import { ToolCallPanel } from "@/components/ToolCallPanel";
import { AnalysisResult } from "@/components/AnalysisResult";
import { CodeEditor } from "@/components/CodeEditor";

export type StreamEvent =
  | { type: "status"; message: string }
  | { type: "tools_loaded"; tools: string[] }
  | { type: "tool_call"; tool: string; input: unknown }
  | { type: "tool_result"; tool: string; result: unknown }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

const EXAMPLE_CODE = `import { useState, useEffect } from 'react';

// TODO: refactor this component
function UserDashboard({ userId }: { userId: string }) {
  const [data, setData] = useState(null);
  const TIMEOUT = 5000;
  const MAX_RETRIES = 3;

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(\`/api/users/\${userId}\`);
        if (response.ok) {
          const json = await response.json();
          if (json.status === 200) {
            if (json.data) {
              if (json.data.user) {
                setData(json.data.user);
                console.log('User loaded:', json.data.user);
              }
            }
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchData();
  }, [userId]);

  function processItems(items: any[]) {
    const result = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items[i].tags.length; j++) {
        if (items[i].tags[j].active) {
          result.push(items[i]);
        }
      }
    }
    return result;
  }

  if (!data) return <div>Loading...</div>;
  return <div>{JSON.stringify(data)}</div>;
}

export default UserDashboard;
`;

export default function Home() {
  const [code, setCode] = useState(EXAMPLE_CODE);
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [analysisText, setAnalysisText] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function runAnalysis() {
    if (!code.trim()) return;

    setEvents([]);
    setAnalysisText("");
    setLoading(true);

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: abortRef.current.signal,
      });

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event: StreamEvent = JSON.parse(line.slice(6));
            if (event.type === "text") {
              setAnalysisText((prev) => prev + event.text);
            } else {
              setEvents((prev) => [...prev, event]);
            }
          } catch {}
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setEvents((prev) => [...prev, { type: "error", message: String(err) }]);
      }
    } finally {
      setLoading(false);
    }
  }

  const hasResults = analysisText || events.some((e) => e.type === "tool_result");

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header style={{
        borderBottom: "1px solid var(--border)",
        padding: "16px 32px",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        background: "var(--surface)",
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: "var(--accent)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16,
        }}>🔍</div>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.3px" }}>CodeLens</h1>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
            AI-powered analysis via Model Context Protocol
          </p>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{
            fontSize: 11, padding: "3px 8px", borderRadius: 4,
            background: "var(--accent-glow)", color: "var(--accent)",
            border: "1px solid var(--accent)",
          }}>MCP Server</span>
          <span style={{
            fontSize: 11, padding: "3px 8px", borderRadius: 4,
            background: "rgba(34,197,94,0.1)", color: "var(--green)",
            border: "1px solid var(--green)",
          }}>Claude claude-sonnet-4-6</span>
        </div>
      </header>

      <div style={{
        flex: 1, display: "grid",
        gridTemplateColumns: hasResults ? "1fr 1fr" : "1fr",
        gridTemplateRows: "1fr",
        gap: 0,
      }}>
        {/* Left: code input */}
        <div style={{
          display: "flex", flexDirection: "column",
          borderRight: hasResults ? "1px solid var(--border)" : "none",
        }}>
          <div style={{
            padding: "16px 24px 12px",
            borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-muted)" }}>
              INPUT CODE
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setCode("")}
                style={{
                  padding: "6px 12px", borderRadius: 6, fontSize: 12,
                  background: "transparent", border: "1px solid var(--border)",
                  color: "var(--text-muted)", cursor: "pointer",
                }}
              >
                Clear
              </button>
              <button
                onClick={() => setCode(EXAMPLE_CODE)}
                style={{
                  padding: "6px 12px", borderRadius: 6, fontSize: 12,
                  background: "transparent", border: "1px solid var(--border)",
                  color: "var(--text-muted)", cursor: "pointer",
                }}
              >
                Load example
              </button>
              <button
                onClick={runAnalysis}
                disabled={loading || !code.trim()}
                style={{
                  padding: "6px 16px", borderRadius: 6, fontSize: 13, fontWeight: 600,
                  background: loading ? "var(--surface-2)" : "var(--accent)",
                  border: "none", color: loading ? "var(--text-muted)" : "white",
                  cursor: loading ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                {loading ? (
                  <>
                    <span style={{
                      width: 12, height: 12, borderRadius: "50%",
                      border: "2px solid var(--text-muted)",
                      borderTopColor: "var(--text)",
                      display: "inline-block",
                      animation: "spin 0.8s linear infinite",
                    }} />
                    Analyzing…
                  </>
                ) : "Analyze →"}
              </button>
            </div>
          </div>
          <CodeEditor value={code} onChange={setCode} />
        </div>

        {/* Right: results */}
        {hasResults && (
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{
              padding: "16px 24px 12px",
              borderBottom: "1px solid var(--border)",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-muted)" }}>
                ANALYSIS
              </span>
              {loading && (
                <span style={{ fontSize: 12, color: "var(--accent)" }}>● live</span>
              )}
            </div>
            <div style={{ flex: 1, overflow: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <ToolCallPanel events={events} />
              {analysisText && <AnalysisResult text={analysisText} />}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
