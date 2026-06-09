export type Severity = "high" | "medium" | "low";

export interface Finding {
  type: string;
  severity: Severity;
  line: number;
  description: string;
  recommendation: string;
}

export type RiskLevel = "none" | "low" | "medium" | "high" | "critical";

export interface SecurityResult {
  findings: Finding[];
  summary: Record<string, number>;
  riskLevel: RiskLevel;
}

export function summarize(findings: Finding[]): SecurityResult {
  const summary: Record<string, number> = {};
  for (const f of findings) {
    summary[f.severity] = (summary[f.severity] ?? 0) + 1;
  }

  const high = summary.high ?? 0;
  const medium = summary.medium ?? 0;

  let riskLevel: RiskLevel = "none";
  if (high >= 3) riskLevel = "critical";
  else if (high >= 1) riskLevel = "high";
  else if (medium >= 1) riskLevel = "medium";
  else if (findings.length > 0) riskLevel = "low";

  return { findings, summary, riskLevel };
}
