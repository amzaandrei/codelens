"use client"

interface Props {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}

export function CodeEditor({ value, onChange, disabled }: Props) {
  return (
    <div className="relative min-h-0 flex-1">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        spellCheck={false}
        placeholder="Paste your code here…"
        className="absolute inset-0 h-full w-full resize-none bg-background px-6 py-5 font-mono text-[13px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
      />
    </div>
  )
}
