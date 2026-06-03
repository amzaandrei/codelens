"use client";

interface Props {
  text: string;
}

export function AnalysisResult({ text }: Props) {
  const lines = text.split("\n");

  return (
    <div style={{
      borderRadius: 10, border: "1px solid var(--border)",
      background: "var(--surface)", overflow: "hidden",
    }}>
      <div style={{
        padding: "10px 14px",
        background: "var(--surface-2)",
        borderBottom: "1px solid var(--border)",
        fontSize: 13, fontWeight: 600, display: "flex", gap: 8, alignItems: "center",
      }}>
        <span>🤖</span> Claude&apos;s Analysis
      </div>
      <div style={{ padding: "14px 16px" }}>
        {lines.map((line, i) => <RenderLine key={i} line={line} />)}
      </div>
    </div>
  );
}

function RenderLine({ line }: { line: string }) {
  if (line.startsWith("# ")) {
    return (
      <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, marginTop: 14 }}>
        {line.slice(2)}
      </h2>
    );
  }
  if (line.startsWith("## ")) {
    return (
      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, marginTop: 12, color: "var(--accent)" }}>
        {line.slice(3)}
      </h3>
    );
  }
  if (line.startsWith("### ")) {
    return (
      <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, marginTop: 10, color: "var(--text-muted)" }}>
        {line.slice(4)}
      </h4>
    );
  }
  if (line.startsWith("- ") || line.startsWith("* ")) {
    return (
      <div style={{ display: "flex", gap: 8, marginBottom: 4, paddingLeft: 4 }}>
        <span style={{ color: "var(--accent)", flexShrink: 0 }}>•</span>
        <span style={{ fontSize: 13, lineHeight: 1.6, color: "var(--text)" }}>
          <InlineMarkdown text={line.slice(2)} />
        </span>
      </div>
    );
  }
  if (line.match(/^\d+\./)) {
    return (
      <div style={{ display: "flex", gap: 8, marginBottom: 4, paddingLeft: 4 }}>
        <span style={{ color: "var(--accent)", flexShrink: 0, fontSize: 13 }}>{line.match(/^\d+/)![0]}.</span>
        <span style={{ fontSize: 13, lineHeight: 1.6 }}>
          <InlineMarkdown text={line.replace(/^\d+\.\s*/, "")} />
        </span>
      </div>
    );
  }
  if (!line.trim()) return <div style={{ height: 8 }} />;

  return (
    <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 4, color: "var(--text)" }}>
      <InlineMarkdown text={line} />
    </p>
  );
}

function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code key={i} style={{
              fontFamily: "monospace", fontSize: 12,
              background: "var(--surface-2)", padding: "1px 5px",
              borderRadius: 3, color: "#a78bfa",
            }}>{part.slice(1, -1)}</code>
          );
        }
        return part;
      })}
    </>
  );
}
