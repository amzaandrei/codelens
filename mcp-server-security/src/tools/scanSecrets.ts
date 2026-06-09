import { Finding, SecurityResult, summarize } from "./types.js";

interface SecretRule {
  type: string;
  regex: RegExp;
  description: string;
  recommendation: string;
}

const RULES: SecretRule[] = [
  {
    type: "private_key",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
    description: "Embedded private key block",
    recommendation: "Never commit private keys. Load them from a secret manager or env var.",
  },
  {
    type: "aws_access_key",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    description: "Hardcoded AWS access key ID",
    recommendation: "Rotate the key immediately and use IAM roles or env-based credentials.",
  },
  {
    type: "provider_api_key",
    regex: /\bsk-[a-zA-Z0-9]{20,}\b/,
    description: "Hardcoded provider API key (e.g. OpenAI/Anthropic style)",
    recommendation: "Move the key to an environment variable and rotate the exposed one.",
  },
  {
    type: "slack_token",
    regex: /\bxox[baprs]-[0-9a-zA-Z-]{10,}\b/,
    description: "Hardcoded Slack token",
    recommendation: "Revoke the token and store secrets outside source control.",
  },
  {
    type: "jwt",
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
    description: "Hardcoded JSON Web Token",
    recommendation: "Do not embed JWTs in code; issue them at runtime.",
  },
  {
    type: "generic_credential",
    regex:
      /\b(?:api[_-]?key|apikey|secret|token|password|passwd|pwd|client[_-]?secret|access[_-]?token)\b\s*[:=]\s*['"][^'"\s]{8,}['"]/i,
    description: "Hardcoded credential assigned to a string literal",
    recommendation: "Read credentials from environment variables or a secrets vault.",
  },
];

function redact(line: string): string {
  const trimmed = line.trim();
  return trimmed.length > 60 ? trimmed.slice(0, 57) + "..." : trimmed;
}

export function scanSecrets(code: string): SecurityResult {
  const lines = code.split("\n");
  const findings: Finding[] = [];

  lines.forEach((line, i) => {
    for (const rule of RULES) {
      if (rule.regex.test(line)) {
        findings.push({
          type: rule.type,
          severity: "high",
          line: i + 1,
          description: `${rule.description}: \`${redact(line)}\``,
          recommendation: rule.recommendation,
        });
        break; // one finding per line is enough
      }
    }
  });

  return summarize(findings);
}
