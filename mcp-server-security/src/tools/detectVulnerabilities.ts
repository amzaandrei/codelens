import { Finding, Severity, SecurityResult, summarize } from "./types.js";

interface VulnRule {
  type: string;
  test: (line: string) => boolean;
  severity: Severity;
  description: string;
  recommendation: string;
}

const SQL_KEYWORDS = /\b(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|WHERE)\b/i;
const INTERPOLATION = /(\$\{.+\}|['"]\s*\+\s*\w|`[^`]*\$\{)/;

const RULES: VulnRule[] = [
  {
    type: "code_injection_eval",
    test: (l) => /\beval\s*\(/.test(l),
    severity: "high",
    description: "Use of eval() — executes arbitrary code (CWE-95)",
    recommendation: "Replace eval() with a safe parser (e.g. JSON.parse) or explicit logic.",
  },
  {
    type: "code_injection_function",
    test: (l) => /\bnew\s+Function\s*\(/.test(l),
    severity: "high",
    description: "Dynamic code execution via new Function() (CWE-95)",
    recommendation: "Avoid constructing functions from strings; use static code paths.",
  },
  {
    type: "command_injection",
    test: (l) => /\b(?:exec|execSync|spawn|spawnSync)\s*\(/.test(l) && INTERPOLATION.test(l),
    severity: "high",
    description: "Shell command built with interpolated input (CWE-78)",
    recommendation: "Use execFile with an argument array and validate/escape inputs.",
  },
  {
    type: "sql_injection",
    test: (l) => SQL_KEYWORDS.test(l) && INTERPOLATION.test(l),
    severity: "high",
    description: "SQL query built via string concatenation/interpolation (CWE-89)",
    recommendation: "Use parameterized queries / prepared statements, never string building.",
  },
  {
    type: "xss_dangerously_set_html",
    test: (l) => /dangerouslySetInnerHTML/.test(l),
    severity: "medium",
    description: "React dangerouslySetInnerHTML can introduce XSS (CWE-79)",
    recommendation: "Render text directly or sanitize HTML with a library like DOMPurify.",
  },
  {
    type: "xss_inner_html",
    test: (l) => /\.innerHTML\s*=/.test(l),
    severity: "medium",
    description: "Direct innerHTML assignment can introduce XSS (CWE-79)",
    recommendation: "Use textContent, or sanitize before assigning to innerHTML.",
  },
  {
    type: "xss_document_write",
    test: (l) => /document\.write\s*\(/.test(l),
    severity: "medium",
    description: "document.write() can enable XSS and blocks parsing (CWE-79)",
    recommendation: "Build DOM nodes with safe APIs instead of document.write().",
  },
];

export function detectVulnerabilities(code: string): SecurityResult {
  const lines = code.split("\n");
  const findings: Finding[] = [];

  lines.forEach((line, i) => {
    for (const rule of RULES) {
      if (rule.test(line)) {
        findings.push({
          type: rule.type,
          severity: rule.severity,
          line: i + 1,
          description: rule.description,
          recommendation: rule.recommendation,
        });
      }
    }
  });

  return summarize(findings);
}
