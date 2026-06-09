"use client"

import { Bot } from "lucide-react"
import { Card } from "@/components/ui/card"

interface Props {
  text: string
}

export function AnalysisResult({ text }: Props) {
  const lines = text.split("\n")

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5 text-sm font-semibold">
        <Bot className="h-4 w-4 text-primary" /> Claude&apos;s Analysis
      </div>
      <div className="px-4 py-3.5">
        {lines.map((line, i) => (
          <RenderLine key={i} line={line} />
        ))}
      </div>
    </Card>
  )
}

function RenderLine({ line }: { line: string }) {
  if (line.startsWith("# ")) {
    return <h2 className="mb-2 mt-3.5 text-base font-bold first:mt-0">{line.slice(2)}</h2>
  }
  if (line.startsWith("## ")) {
    return <h3 className="mb-1.5 mt-3 text-sm font-semibold text-primary first:mt-0">{line.slice(3)}</h3>
  }
  if (line.startsWith("### ")) {
    return (
      <h4 className="mb-1 mt-2.5 text-[13px] font-semibold text-muted-foreground first:mt-0">
        {line.slice(4)}
      </h4>
    )
  }
  if (line.startsWith("- ") || line.startsWith("* ")) {
    return (
      <div className="mb-1 flex gap-2 pl-1">
        <span className="shrink-0 text-primary">•</span>
        <span className="text-[13px] leading-relaxed">
          <InlineMarkdown text={line.slice(2)} />
        </span>
      </div>
    )
  }
  const ordered = line.match(/^(\d+)\.\s+(.*)/)
  if (ordered) {
    return (
      <div className="mb-1 flex gap-2 pl-1">
        <span className="shrink-0 text-[13px] text-primary">{ordered[1]}.</span>
        <span className="text-[13px] leading-relaxed">
          <InlineMarkdown text={ordered[2]} />
        </span>
      </div>
    )
  }
  if (!line.trim()) return <div className="h-2" />

  return (
    <p className="mb-1 text-[13px] leading-relaxed">
      <InlineMarkdown text={line} />
    </p>
  )
}

function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={i}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-violet-400"
            >
              {part.slice(1, -1)}
            </code>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}
