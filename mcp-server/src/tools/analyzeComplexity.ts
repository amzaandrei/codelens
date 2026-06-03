export interface ComplexityResult {
  totalLines: number;
  codeLines: number;
  commentLines: number;
  blankLines: number;
  functionCount: number;
  classCount: number;
  maxNestingDepth: number;
  averageFunctionLength: number;
  cyclomaticComplexityEstimate: number;
}

export function analyzeComplexity(code: string, language?: string): ComplexityResult {
  const lines = code.split("\n");
  const totalLines = lines.length;

  let blankLines = 0;
  let commentLines = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { blankLines++; continue; }
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("*") ||
      trimmed.startsWith("/*") ||
      trimmed.startsWith("<!--")
    ) {
      commentLines++;
    }
  }

  const codeLines = totalLines - blankLines - commentLines;

  // Detect functions across common languages
  const functionPatterns = [
    /\bfunction\s+\w+\s*\(/g,          // JS/TS function declarations
    /\b(?:async\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:async\s*)?\(.*\)\s*=>/g, // arrow functions
    /\bdef\s+\w+\s*\(/g,               // Python
    /\bfunc\s+\w+\s*\(/g,              // Go
    /\b(?:public|private|protected|static)?\s*\w+\s+\w+\s*\([^)]*\)\s*\{/g, // Java/C#
  ];

  let functionCount = 0;
  for (const pattern of functionPatterns) {
    functionCount += (code.match(pattern) ?? []).length;
  }

  const classCount = (code.match(/\bclass\s+\w+/g) ?? []).length;

  // Estimate nesting depth by tracking brace / indent depth
  let maxDepth = 0;
  let currentDepth = 0;
  for (const line of lines) {
    currentDepth += (line.match(/\{/g) ?? []).length;
    currentDepth -= (line.match(/\}/g) ?? []).length;
    if (currentDepth > maxDepth) maxDepth = currentDepth;
    if (currentDepth < 0) currentDepth = 0;
  }

  const averageFunctionLength =
    functionCount > 0 ? Math.round(codeLines / functionCount) : codeLines;

  // Cyclomatic complexity estimate: count branching keywords
  const branches = (
    code.match(/\b(if|else if|while|for|case|catch|\?\s*[^:]+:)/g) ?? []
  ).length;
  const cyclomaticComplexityEstimate = branches + 1;

  return {
    totalLines,
    codeLines,
    commentLines,
    blankLines,
    functionCount,
    classCount,
    maxNestingDepth: maxDepth,
    averageFunctionLength,
    cyclomaticComplexityEstimate,
  };
}
