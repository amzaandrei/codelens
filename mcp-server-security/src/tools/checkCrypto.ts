import { Finding, Severity, SecurityResult, summarize } from "./types.js";

interface CryptoRule {
  type: string;
  test: (line: string) => boolean;
  severity: Severity;
  description: string;
  recommendation: string;
}

const RULES: CryptoRule[] = [
  {
    type: "weak_hash",
    test: (l) => /createHash\s*\(\s*['"](?:md5|sha1)['"]/i.test(l) || /\b(?:md5|sha1)\s*\(/i.test(l),
    severity: "high",
    description: "Weak hash function (MD5/SHA-1) is collision-prone (CWE-327)",
    recommendation: "Use SHA-256+ for integrity, and bcrypt/scrypt/argon2 for passwords.",
  },
  {
    type: "insecure_random",
    test: (l) => /Math\.random\s*\(\)/.test(l),
    severity: "medium",
    description: "Math.random() is not cryptographically secure (CWE-338)",
    recommendation: "Use crypto.randomBytes / crypto.getRandomValues for tokens and IDs.",
  },
  {
    type: "weak_cipher",
    test: (l) => /\b(?:des|rc4|rc2)\b/i.test(l) && /(?:cipher|crypt|algorithm)/i.test(l),
    severity: "high",
    description: "Weak/broken cipher (DES/RC4/RC2) in use (CWE-327)",
    recommendation: "Use AES-256-GCM or another modern authenticated cipher.",
  },
  {
    type: "ecb_mode",
    test: (l) => /-ecb\b/i.test(l) || /['"]ecb['"]/i.test(l),
    severity: "high",
    description: "ECB block mode leaks plaintext patterns (CWE-327)",
    recommendation: "Use an authenticated mode such as GCM with a unique IV.",
  },
  {
    type: "hardcoded_iv",
    test: (l) => /\b(?:iv|salt)\b\s*[:=]\s*['"][^'"]+['"]/i.test(l),
    severity: "medium",
    description: "Hardcoded IV/salt weakens encryption (CWE-329/760)",
    recommendation: "Generate a random IV/salt per operation and store it alongside the data.",
  },
];

export function checkCrypto(code: string): SecurityResult {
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
