"use client"

import {
  BarChart3,
  SearchCode,
  Boxes,
  Wrench,
  Server,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ChevronRight,
  KeyRound,
  ShieldAlert,
  Lock,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { StreamEvent } from "@/app/page"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface Props {
  events: StreamEvent[]
}

const TOOL_META: Record<string, { icon: LucideIcon; label: string }> = {
  analyze_complexity: { icon: BarChart3, label: "Complexity Analysis" },
  detect_code_smells: { icon: SearchCode, label: "Code Smell Detection" },
  extract_structure: { icon: Boxes, label: "Structure Extraction" },
  scan_secrets: { icon: KeyRound, label: "Secret Scan" },
  detect_vulnerabilities: { icon: ShieldAlert, label: "Vulnerability Scan" },
  check_crypto: { icon: Lock, label: "Crypto Check" },
}

const SECURITY_TOOLS = new Set(["scan_secrets", "detect_vulnerabilities", "check_crypto"])

export function ToolCallPanel({ events }: Props) {
  const toolsLoaded = events.find((e) => e.type === "tools_loaded")
  const toolCalls = events.filter((e) => e.type === "tool_call")
  const toolResults = events.filter((e) => e.type === "tool_result")
  const statusEvents = events.filter((e) => e.type === "status")
  const errorEvent = events.find((e) => e.type === "error")

  if (!events.length) return null

  return (
    <div className="flex flex-col gap-3">
      {toolsLoaded?.type === "tools_loaded" && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-primary">
            <Server className="h-3.5 w-3.5" />
            {toolsLoaded.servers.length} MCP server{toolsLoaded.servers.length === 1 ? "" : "s"} connected
            <span className="font-normal text-muted-foreground">
              ({toolsLoaded.servers.join(" · ")})
            </span>
          </div>
          <div className="mt-1 text-muted-foreground">
            {toolsLoaded.tools.length} tools aggregated:{" "}
            <span className="font-mono">{toolsLoaded.tools.join(", ")}</span>
          </div>
        </div>
      )}

      {!toolResults.length &&
        statusEvents.map(
          (e, i) =>
            e.type === "status" && (
              <div key={i} className="flex items-center gap-1.5 pl-1 text-xs text-muted-foreground">
                <ChevronRight className="h-3 w-3" /> {e.message}
              </div>
            )
        )}

      {toolCalls.map((call, i) => {
        if (call.type !== "tool_call") return null
        const result = toolResults.find((r) => r.type === "tool_result" && r.tool === call.tool)
        return (
          <ToolCard
            key={i}
            name={call.tool}
            result={result && result.type === "tool_result" ? result.result : null}
          />
        )
      })}

      {errorEvent?.type === "error" && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <div className="font-semibold">Analysis failed</div>
            <div className="mt-0.5 opacity-90">{errorEvent.message}</div>
          </div>
        </div>
      )}
    </div>
  )
}

function ToolCard({ name, result }: { name: string; result: unknown }) {
  const meta = TOOL_META[name] ?? { icon: Wrench, label: name }
  const Icon = meta.icon

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
        <Icon className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">{meta.label}</span>
        {result ? (
          <Badge variant="outline" className="ml-auto gap-1 border-emerald-500/40 text-emerald-500">
            <CheckCircle2 className="h-3 w-3" /> done
          </Badge>
        ) : (
          <Badge variant="outline" className="ml-auto gap-1 border-primary/40 text-primary">
            <Loader2 className="h-3 w-3 animate-spin" /> running
          </Badge>
        )}
      </div>
      {result != null && <ResultBody name={name} data={result} />}
    </Card>
  )
}

function ResultBody({ name, data }: { name: string; data: unknown }) {
  if (name === "analyze_complexity") return <ComplexityBody data={data as ComplexityData} />
  if (name === "detect_code_smells") return <SmellsBody data={data as SmellsData} />
  if (name === "extract_structure") return <StructureBody data={data as StructureData} />
  if (SECURITY_TOOLS.has(name)) return <SecurityBody data={data as SecurityData} />
  return (
    <pre className="max-h-48 overflow-auto p-3 text-[11px]">{JSON.stringify(data, null, 2)}</pre>
  )
}

interface ComplexityData {
  totalLines: number
  codeLines: number
  functionCount: number
  classCount: number
  maxNestingDepth: number
  cyclomaticComplexityEstimate: number
}

function ComplexityBody({ data }: { data: ComplexityData }) {
  const metrics = [
    { label: "Total lines", value: data.totalLines },
    { label: "Code lines", value: data.codeLines },
    { label: "Functions", value: data.functionCount },
    { label: "Classes", value: data.classCount },
    { label: "Max nesting", value: data.maxNestingDepth },
    { label: "Cyclomatic est.", value: data.cyclomaticComplexityEstimate },
  ]
  return (
    <div className="grid grid-cols-3 gap-px bg-border">
      {metrics.map(({ label, value }) => (
        <div key={label} className="bg-card px-3 py-2.5">
          <div className="text-lg font-bold tabular-nums">{value}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  )
}

interface Smell {
  type: string
  severity: "high" | "medium" | "low"
  line: number
  description: string
}
interface SmellsData {
  smells: Smell[]
  score: number
  summary: Record<string, number>
}

const SEVERITY_CLASSES: Record<string, string> = {
  high: "border-red-500/40 text-red-500 bg-red-500/10",
  medium: "border-amber-500/40 text-amber-500 bg-amber-500/10",
  low: "border-emerald-500/40 text-emerald-500 bg-emerald-500/10",
}

function SmellsBody({ data }: { data: SmellsData }) {
  const scoreClass =
    data.score >= 80 ? "text-emerald-500" : data.score >= 50 ? "text-amber-500" : "text-red-500"

  return (
    <div className="px-4 py-3">
      <div className="mb-3 flex items-baseline gap-2">
        <span className={cn("text-2xl font-bold tabular-nums", scoreClass)}>{data.score}</span>
        <span className="text-xs text-muted-foreground">/ 100 quality score</span>
      </div>
      <div className="flex flex-col">
        {data.smells.slice(0, 5).map((smell, i) => (
          <div key={i} className="flex items-start gap-2 border-t py-1.5 first:border-t-0">
            <span
              className={cn(
                "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold",
                SEVERITY_CLASSES[smell.severity]
              )}
            >
              {smell.severity.toUpperCase()}
            </span>
            <span className="text-xs text-muted-foreground">
              <span className="font-mono text-primary">L{smell.line}</span> {smell.description}
            </span>
          </div>
        ))}
      </div>
      {data.smells.length > 5 && (
        <div className="mt-2 text-xs text-muted-foreground">
          +{data.smells.length - 5} more issue{data.smells.length - 5 > 1 ? "s" : ""}
        </div>
      )}
      {data.smells.length === 0 && (
        <div className="text-xs text-emerald-500">No code smells detected.</div>
      )}
    </div>
  )
}

interface StructureData {
  imports: string[]
  exports: string[]
  functions: string[]
  classes: string[]
  interfaces: string[]
}

function StructureBody({ data }: { data: StructureData }) {
  const sections = [
    { label: "Functions", items: data.functions, cls: "border-violet-500/40 text-violet-400 bg-violet-500/10" },
    { label: "Classes", items: data.classes, cls: "border-amber-500/40 text-amber-400 bg-amber-500/10" },
    { label: "Interfaces", items: data.interfaces, cls: "border-sky-500/40 text-sky-400 bg-sky-500/10" },
    { label: "Exports", items: data.exports, cls: "border-emerald-500/40 text-emerald-400 bg-emerald-500/10" },
    { label: "Imports", items: data.imports.slice(0, 3), cls: "border-border text-muted-foreground bg-muted/40" },
  ].filter((s) => s.items.length > 0)

  if (!sections.length) {
    return <div className="px-4 py-3 text-xs text-muted-foreground">No structure detected.</div>
  }

  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      {sections.map(({ label, items, cls }) => (
        <div key={label}>
          <div className="mb-1 text-[11px] font-semibold text-muted-foreground">{label}</div>
          <div className="flex flex-wrap gap-1.5">
            {items.map((item, i) => (
              <span key={i} className={cn("rounded border px-2 py-0.5 font-mono text-[11px]", cls)}>
                {item.length > 40 ? item.slice(0, 40) + "…" : item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

interface SecurityFinding {
  type: string
  severity: "high" | "medium" | "low"
  line: number
  description: string
  recommendation: string
}
interface SecurityData {
  findings: SecurityFinding[]
  riskLevel: "none" | "low" | "medium" | "high" | "critical"
  summary: Record<string, number>
}

const RISK_CLASSES: Record<string, string> = {
  none: "border-emerald-500/40 text-emerald-500 bg-emerald-500/10",
  low: "border-emerald-500/40 text-emerald-500 bg-emerald-500/10",
  medium: "border-amber-500/40 text-amber-500 bg-amber-500/10",
  high: "border-red-500/40 text-red-500 bg-red-500/10",
  critical: "border-red-500/60 text-red-500 bg-red-500/15",
}

function SecurityBody({ data }: { data: SecurityData }) {
  return (
    <div className="px-4 py-3">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-[11px] text-muted-foreground">Risk level</span>
        <span
          className={cn(
            "rounded border px-2 py-0.5 text-[11px] font-bold uppercase",
            RISK_CLASSES[data.riskLevel]
          )}
        >
          {data.riskLevel}
        </span>
        <span className="ml-auto text-[11px] text-muted-foreground">
          {data.findings.length} finding{data.findings.length === 1 ? "" : "s"}
        </span>
      </div>

      {data.findings.length === 0 ? (
        <div className="text-xs text-emerald-500">No issues detected.</div>
      ) : (
        <div className="flex flex-col">
          {data.findings.slice(0, 6).map((f, i) => (
            <div key={i} className="border-t py-2 first:border-t-0">
              <div className="flex items-start gap-2">
                <span
                  className={cn(
                    "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold",
                    SEVERITY_CLASSES[f.severity]
                  )}
                >
                  {f.severity.toUpperCase()}
                </span>
                <span className="text-xs text-foreground">
                  <span className="font-mono text-primary">L{f.line}</span> {f.description}
                </span>
              </div>
              <div className="mt-1 pl-[3.25rem] text-[11px] text-muted-foreground">
                → {f.recommendation}
              </div>
            </div>
          ))}
          {data.findings.length > 6 && (
            <div className="mt-2 text-xs text-muted-foreground">
              +{data.findings.length - 6} more
            </div>
          )}
        </div>
      )}
    </div>
  )
}
