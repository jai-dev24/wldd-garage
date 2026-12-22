/**
 * Looks for things that resemble credentials in text people paste into WLDD Garage.
 * It is a safety net, not a guarantee: it warns, the person decides.
 */

export type SecretFinding = {
  field: string;
  kind: string;
  preview: string; // masked
  line: number;
};

const PATTERNS: { kind: string; re: RegExp }[] = [
  { kind: "Anthropic API key", re: /sk-ant-[A-Za-z0-9_-]{20,}/g },
  { kind: "OpenAI API key", re: /sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}/g },
  { kind: "AWS access key", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { kind: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { kind: "Google OAuth secret", re: /\bGOCSPX-[A-Za-z0-9_-]{20,}/g },
  { kind: "GitHub token", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/g },
  { kind: "Slack token", re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/g },
  { kind: "Slack webhook", re: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]{20,}/g },
  { kind: "Discord webhook", re: /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/g },
  { kind: "Stripe key", re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { kind: "Supabase service key", re: /\bsb_secret_[A-Za-z0-9_-]{20,}/g },
  { kind: "Telegram bot token", re: /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/g },
  { kind: "Private key", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY(?: BLOCK)?-----/g },
  { kind: "JSON Web Token", re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { kind: "Connection string with password", re: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s:/@]+:[^\s@/]{3,}@[^\s]+/g },
];

// key = "value" style assignments with a high-entropy value.
const ASSIGNMENT =
  /\b([A-Za-z0-9_]*(?:api[_-]?key|secret|token|passw(?:or)?d|access[_-]?key|auth|bearer|client[_-]?secret)[A-Za-z0-9_]*)\b\s*["']?\s*[:=]\s*["'`]?([A-Za-z0-9+/_\-.=]{16,})["'`]?/gi;

const PLACEHOLDER = /^(?:x+|\*+|your[_-]|<|\$\{|process\.env|env\(|example|changeme|placeholder|dummy|test|xxx|redacted|null|undefined|true|false)/i;

function entropy(s: string): number {
  const freq = new Map<string, number>();
  for (const ch of s) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  let e = 0;
  for (const n of freq.values()) {
    const p = n / s.length;
    e -= p * Math.log2(p);
  }
  return e;
}

function mask(s: string): string {
  if (s.length <= 8) return "•".repeat(s.length);
  return `${s.slice(0, 4)}${"•".repeat(Math.min(12, s.length - 6))}${s.slice(-2)}`;
}

function lineOf(text: string, index: number): number {
  let n = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

export function scanText(field: string, text: string | null | undefined): SecretFinding[] {
  if (!text) return [];
  const findings: SecretFinding[] = [];
  const seen = new Set<string>();

  for (const { kind, re } of PATTERNS) {
    for (const m of text.matchAll(re)) {
      const key = `${m.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({ field, kind, preview: mask(m[0]), line: lineOf(text, m.index ?? 0) });
    }
  }

  for (const m of text.matchAll(ASSIGNMENT)) {
    const value = m[2];
    if (PLACEHOLDER.test(value) || entropy(value) < 3.5) continue;
    const idx = (m.index ?? 0) + m[0].indexOf(value);
    if ([...seen].some((s) => Math.abs(Number(s) - idx) < 4)) continue;
    seen.add(String(idx));
    findings.push({ field, kind: `Possible secret in "${m[1]}"`, preview: mask(value), line: lineOf(text, idx) });
  }

  return findings;
}

export function scanFields(fields: Record<string, string | null | undefined>): SecretFinding[] {
  return Object.entries(fields).flatMap(([field, text]) => scanText(field, text));
}
