"use client";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export function CodeEditor({ value, onChange }: Props) {
  return (
    <div style={{ flex: 1, position: "relative" }}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder="Paste your code here…"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          background: "var(--bg)",
          color: "var(--text)",
          border: "none",
          outline: "none",
          resize: "none",
          padding: "20px 24px",
          fontFamily: '"SF Mono", "Fira Code", "Cascadia Code", monospace',
          fontSize: 13,
          lineHeight: 1.7,
          tabSize: 2,
        }}
      />
    </div>
  );
}
