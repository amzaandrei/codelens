"use client";

import type { StreamEvent } from "@/app/page";

interface Props {
  events: StreamEvent[];
}

const TOOL_ICONS: Record<string, string> = {
  analyze_complexity: "📊",
  detect_code_smells: "🔍",
  extract_structure: "🗂️",
};

const TOOL_LABELS: Record<string, string> = {
  analyze_complexity: "Complexity Analysis",
  detect_code_smells: "Code Smell Detection",
  extract_structure: "Structure Extraction",
};

export function ToolCallPanel({ events }: Props) {
  const toolsLoaded = events.find((e) => e.type === "tools_loaded");
  const toolCalls = events.filter((e) => e.type === "tool_call");
  const toolResults = events.filter((e) => e.type === "tool_result");
  const statusEvents = events.filter((e) => e.type === "status");

  if (!events.length) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* MCP info bar */}
      {toolsLoaded && toolsLoaded.type === "tools_loaded" && (
        <div style={{
          padding: "10px 14px", borderRadius: 8,
          background: "var(--accent-glow)", border: "1px solid var(--accent)",
          fontSize: 12,
        }}>
          <div style={{ fontWeight: 600, color: "var(--accent)", marginBottom: 4 }}>
            MCP Server connected
          </div>
          <div style={{ color: "var(--text-muted)" }}>
            Tools available: {toolsLoaded.tools.join(", ")}
          </div>
        </div>
      )}

      {/* Status messages */}
      {statusEvents.map((e, i) => e.type === "status" && (
        <div key={i} style={{ fontSize: 12, color: "var(--text-muted)", paddingLeft: 4 }}>
          › {e.message}
        </div>
      ))}

      {/* Tool calls */}
      {toolCalls.map((call, i) => {
        if (call.type !== "tool_call") return null;
        const result = toolResults.find(
          (r) => r.type === "tool_result" && r.tool === call.tool
        );

        return (
          <ToolCard
            key={i}
            name={call.tool}
            result={result && result.type === "tool_result" ? result.result : null}
          />
        );
      })}
    </div>
  );
}

function ToolCard({ name, result }: { name: string; result: unknown }) {
  return (
    <div style={{
      borderRadius: 10, border: "1px solid var(--border)",
      background: "var(--surface)", overflow: "hidden",
    }}>
      <div style={{
        padding: "10px 14px", display: "flex", alignItems: "center", gap: 8,
        borderBottom: result ? "1px solid var(--border)" : "none",
        background: "var(--surface-2)",
      }}>
        <span style={{ fontSize: 15 }}>{TOOL_ICONS[name] ?? "🔧"}</span>
        <span style={{ fontSize: 13, fontWeight: 600 }}>
          {TOOL_LABELS[name] ?? name}
        </span>
        {result ? (
          <span style={{
            marginLeft: "auto", fontSize: 11, color: "var(--green)",
            padding: "2px 8px", borderRadius: 4, background: "rgba(34,197,94,0.1)",
          }}>done</span>
        ) : (
          <span style={{
            marginLeft: "auto", fontSize: 11, color: "var(--accent)",
            padding: "2px 8px", borderRadius: 4, background: "var(--accent-glow)",
          }}>running…</span>
        )}
      </div>

      {result && <ResultBody name={name} data={result} />}
    </div>
  );
}

function ResultBody({ name, data }: { name: string; data: unknown }) {
  if (name === "analyze_complexity") return <ComplexityBody data={data as ComplexityData} />;
  if (name === "detect_code_smells") return <SmellsBody data={data as SmellsData} />;
  if (name === "extract_structure") return <StructureBody data={data as StructureData} />;
  return (
    <pre style={{ padding: 12, fontSize: 11, overflow: "auto", maxHeight: 200 }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

interface ComplexityData {
  totalLines: number;
  codeLines: number;
  functionCount: number;
  classCount: number;
  maxNestingDepth: number;
  cyclomaticComplexityEstimate: number;
}

function ComplexityBody({ data }: { data: ComplexityData }) {
  const metrics = [
    { label: "Total lines", value: data.totalLines },
    { label: "Code lines", value: data.codeLines },
    { label: "Functions", value: data.functionCount },
    { label: "Classes", value: data.classCount },
    { label: "Max nesting", value: data.maxNestingDepth },
    { label: "Cyclomatic est.", value: data.cyclomaticComplexityEstimate },
  ];
  return (
    <div style={{
      display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
      gap: 1, background: "var(--border)",
    }}>
      {metrics.map(({ label, value }) => (
        <div key={label} style={{ background: "var(--surface)", padding: "10px 12px" }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{value}</div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

interface Smell { type: string; severity: string; line: number; description: string; }
interface SmellsData { smells: Smell[]; score: number; summary: Record<string, number>; }

const SEVERITY_COLOR: Record<string, string> = {
  high: "var(--red)",
  medium: "var(--yellow)",
  low: "var(--green)",
};

function SmellsBody({ data }: { data: SmellsData }) {
  const scoreColor = data.score >= 80 ? "var(--green)" : data.score >= 50 ? "var(--yellow)" : "var(--red)";
  return (
    <div style={{ padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: scoreColor }}>{data.score}</span>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/ 100 quality score</span>
      </div>
      {data.smells.slice(0, 5).map((smell, i) => (
        <div key={i} style={{
          display: "flex", gap: 8, padding: "6px 0",
          borderTop: i > 0 ? "1px solid var(--border)" : "none",
          alignItems: "flex-start",
        }}>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4, marginTop: 1,
            color: SEVERITY_COLOR[smell.severity],
            background: `${SEVERITY_COLOR[smell.severity]}22`,
            whiteSpace: "nowrap",
          }}>{smell.severity.toUpperCase()}</span>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            <span style={{ color: "var(--accent)", fontFamily: "monospace" }}>L{smell.line}</span>
            {" "}{smell.description}
          </span>
        </div>
      ))}
      {data.smells.length > 5 && (
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
          +{data.smells.length - 5} more issues
        </div>
      )}
    </div>
  );
}

interface StructureData {
  imports: string[];
  exports: string[];
  functions: string[];
  classes: string[];
  interfaces: string[];
}

function StructureBody({ data }: { data: StructureData }) {
  const sections = [
    { label: "Functions", items: data.functions, color: "#a78bfa" },
    { label: "Classes", items: data.classes, color: "#f59e0b" },
    { label: "Exports", items: data.exports, color: "var(--green)" },
    { label: "Imports", items: data.imports.slice(0, 3), color: "var(--text-muted)" },
  ].filter((s) => s.items.length > 0);

  return (
    <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
      {sections.map(({ label, items, color }) => (
        <div key={label}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4 }}>
            {label}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {items.map((item, i) => (
              <span key={i} style={{
                fontSize: 11, fontFamily: "monospace",
                padding: "2px 8px", borderRadius: 4,
                background: `${color}22`, color,
                border: `1px solid ${color}44`,
              }}>{item.length > 40 ? item.slice(0, 40) + "…" : item}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
