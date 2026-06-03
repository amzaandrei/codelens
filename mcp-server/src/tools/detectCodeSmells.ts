export interface CodeSmell {
  type: string;
  severity: "low" | "medium" | "high";
  line: number;
  description: string;
}

export interface CodeSmellsResult {
  smells: CodeSmell[];
  summary: Record<string, number>;
  score: number; // 0–100, higher = cleaner
}

export function detectCodeSmells(code: string): CodeSmellsResult {
  const lines = code.split("\n");
  const smells: CodeSmell[] = [];

  // TODO / FIXME comments
  lines.forEach((line, i) => {
    if (/\b(TODO|FIXME|HACK|XXX)\b/i.test(line)) {
      smells.push({
        type: "todo_comment",
        severity: "low",
        line: i + 1,
        description: `Unresolved comment: "${line.trim()}"`,
      });
    }
  });

  // Debug / console statements
  lines.forEach((line, i) => {
    if (/\b(console\.(log|warn|error|debug)|print\(|printf\(|System\.out\.print)\b/.test(line)) {
      smells.push({
        type: "debug_statement",
        severity: "medium",
        line: i + 1,
        description: `Debug statement found: "${line.trim()}"`,
      });
    }
  });

  // Magic numbers (bare numbers that aren't 0 or 1)
  lines.forEach((line, i) => {
    const matches = line.match(/(?<![.\w])(?:[2-9]\d{2,}|\d{4,})(?![.\w])/g);
    if (matches) {
      smells.push({
        type: "magic_number",
        severity: "low",
        line: i + 1,
        description: `Magic number(s) detected: ${matches.join(", ")}`,
      });
    }
  });

  // Long functions (heuristic: count lines between function declaration and closing brace)
  let inFunction = false;
  let funcStart = 0;
  let depth = 0;

  lines.forEach((line, i) => {
    const opens = (line.match(/\{/g) ?? []).length;
    const closes = (line.match(/\}/g) ?? []).length;

    if (!inFunction && /\b(function\s+\w+|def\s+\w+|func\s+\w+)\s*\(/.test(line)) {
      inFunction = true;
      funcStart = i;
      depth = 0;
    }

    if (inFunction) {
      depth += opens - closes;
      if (depth <= 0 && i > funcStart) {
        const length = i - funcStart + 1;
        if (length > 40) {
          smells.push({
            type: "long_function",
            severity: length > 80 ? "high" : "medium",
            line: funcStart + 1,
            description: `Function starting at line ${funcStart + 1} is ${length} lines long`,
          });
        }
        inFunction = false;
      }
    }
  });

  // Deep nesting (4+ levels)
  let maxDepth = 0;
  let runningDepth = 0;
  lines.forEach((line, i) => {
    runningDepth += (line.match(/\{/g) ?? []).length;
    runningDepth -= (line.match(/\}/g) ?? []).length;
    if (runningDepth < 0) runningDepth = 0;
    if (runningDepth > maxDepth) maxDepth = runningDepth;
    if (runningDepth >= 4) {
      smells.push({
        type: "deep_nesting",
        severity: runningDepth >= 6 ? "high" : "medium",
        line: i + 1,
        description: `Nesting depth of ${runningDepth} detected`,
      });
    }
  });

  // Deduplicate deep_nesting to one entry per block
  const deduped = smells.filter((s, idx, arr) => {
    if (s.type !== "deep_nesting") return true;
    return idx === arr.findIndex((x) => x.type === "deep_nesting" && x.line === s.line);
  });

  const summary: Record<string, number> = {};
  for (const smell of deduped) {
    summary[smell.type] = (summary[smell.type] ?? 0) + 1;
  }

  const highCount = deduped.filter((s) => s.severity === "high").length;
  const mediumCount = deduped.filter((s) => s.severity === "medium").length;
  const lowCount = deduped.filter((s) => s.severity === "low").length;
  const penalty = highCount * 15 + mediumCount * 7 + lowCount * 2;
  const score = Math.max(0, 100 - penalty);

  return { smells: deduped, summary, score };
}
