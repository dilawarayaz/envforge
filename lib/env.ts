export type EnvVar = { key: string; value: string; line: number; comment?: string };
export type Issue = { level: "error" | "warn" | "info"; line?: number; key?: string; message: string };

const SECRET_RE = /(SECRET|TOKEN|PASSWORD|PASSWD|_PASS\b|PASS_|PRIVATE|API_?KEY|AUTH|CREDENTIAL|DATABASE_URL|DSN)/i;
const PLACEHOLDER_RE = /^(your[_-]?|xxx+|changeme|change_me|example|placeholder|todo|replace|insert|dummy|test[_-]?key)/i;

export function parseEnv(text: string): { vars: EnvVar[]; issues: Issue[] } {
  const vars: EnvVar[] = []; const issues: Issue[] = []; const seen = new Map<string, number>();
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = i + 1; const t = raw.trim();
    if (!t || t.startsWith("#")) return;
    const body = t.startsWith("export ") ? t.slice(7).trim() : t;
    const eq = body.indexOf("=");
    if (eq === -1) { issues.push({ level: "error", line, message: `Line ${line}: no "=" found — this line will be ignored by most loaders.` }); return; }
    const key = body.slice(0, eq).trim();
    let value = body.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) issues.push({ level: "error", line, key, message: `Line ${line}: "${key}" is not a valid variable name (letters, digits, underscore; cannot start with a digit).` });
    if (key !== key.toUpperCase()) issues.push({ level: "warn", line, key, message: `${key}: convention is UPPER_SNAKE_CASE — some tools are case-sensitive.` });
    if (seen.has(key)) issues.push({ level: "error", line, key, message: `${key} is defined again (first on line ${seen.get(key)}). The later value usually wins — remove one.` });
    else seen.set(key, line);
    const quoted = (value.startsWith('"') && value.endsWith('"') && value.length > 1) || (value.startsWith("'") && value.endsWith("'") && value.length > 1);
    if (quoted) value = value.slice(1, -1);
    else {
      const hash = value.indexOf(" #");
      if (hash !== -1) value = value.slice(0, hash).trim();
      if (/\s/.test(value)) issues.push({ level: "warn", line, key, message: `${key}: value contains spaces but is not quoted — wrap it in quotes.` });
      if (value.includes("#")) issues.push({ level: "warn", line, key, message: `${key}: value contains "#" — quote it or loaders may treat the rest as a comment.` });
    }
    if (value === "") issues.push({ level: "warn", line, key, message: `${key} is empty — the app may fail at runtime or silently use a default.` });
    if (PLACEHOLDER_RE.test(value)) issues.push({ level: "warn", line, key, message: `${key} still looks like a placeholder value.` });
    if (SECRET_RE.test(key) && value && value.length < 16 && !PLACEHOLDER_RE.test(value))
      issues.push({ level: "warn", line, key, message: `${key} looks like a secret but is only ${value.length} characters — consider a longer, random value.` });
    if (/^(NEXT_PUBLIC_|VITE_|REACT_APP_|PUBLIC_)/.test(key) && SECRET_RE.test(key))
      issues.push({ level: "error", line, key, message: `${key} is public-prefixed but sounds like a secret — it will be shipped to every visitor's browser. Rename it without the public prefix.` });
    if (/^[a-z][a-z0-9+.-]*:\/\/[^/\s:]+:[^@\s]+@/i.test(value))
      issues.push({ level: "info", line, key, message: `${key} embeds credentials in a URL — make sure this file never reaches git.` });
    vars.push({ key, value, line });
  });
  return { vars, issues };
}

export const isSecret = (key: string) => SECRET_RE.test(key);
export function maskValue(key: string, value: string): string {
  if (!value) return "(empty)";
  if (!isSecret(key)) return value;
  return value.length <= 4 ? "••••" : value.slice(0, 2) + "••••••" + value.slice(-2);
}
export function toExample(vars: EnvVar[]): string {
  return ["# Copy this file to .env and fill in real values. Never commit .env.", ...vars.map(v => `${v.key}=${isSecret(v.key) ? "" : v.value}`)].join("\n") + "\n";
}
export function toClean(vars: EnvVar[]): string {
  return vars.map(v => `${v.key}=${/\s|#/.test(v.value) ? `"${v.value.replace(/"/g, '\\"')}"` : v.value}`).join("\n") + "\n";
}
export function toJSON(vars: EnvVar[]): string {
  return JSON.stringify(Object.fromEntries(vars.map(v => [v.key, v.value])), null, 2);
}
export function toDocker(vars: EnvVar[]): string {
  return vars.map(v => `  -e ${v.key}="${v.value}" \\`).join("\n").replace(/ \\$/, "");
}
export function toActions(vars: EnvVar[]): string {
  return ["env:", ...vars.map(v => `  ${v.key}: \${{ secrets.${v.key} }}`)].join("\n");
}
export function compare(a: EnvVar[], b: EnvVar[]) {
  const ka = new Set(a.map(v => v.key)); const kb = new Set(b.map(v => v.key));
  const mapB = new Map(b.map(v => [v.key, v.value]));
  return {
    onlyA: [...ka].filter(k => !kb.has(k)),
    onlyB: [...kb].filter(k => !ka.has(k)),
    different: a.filter(v => kb.has(v.key) && mapB.get(v.key) !== v.value).map(v => v.key),
    same: a.filter(v => kb.has(v.key) && mapB.get(v.key) === v.value).map(v => v.key),
  };
}
export const SAMPLE = `# App
NODE_ENV=production
PORT=3000
NEXT_PUBLIC_APP_URL=https://myapp.example.com

# Database & auth
DATABASE_URL=postgres://app:s3cure-pass@db.example.com:5432/myapp
JWT_SECRET=9f2ka81mzqpw74hd0xvn6brt5yce3g1s
NEXT_PUBLIC_API_KEY=should-not-be-public-123

# Payments
STRIPE_SECRET_KEY=sk_live_example_do_not_use_123456
STRIPE_WEBHOOK_SECRET=
SMTP_HOST=smtp.example.com
SMTP_PASS=short
FEATURE_FLAG_BETA=true
lowercase_key=oops
PORT=4000
`;
export const SAMPLE_B = `NODE_ENV=staging
PORT=3000
NEXT_PUBLIC_APP_URL=https://staging.example.com
DATABASE_URL=postgres://app:other@db.example.com:5432/myapp
JWT_SECRET=another-secret-value-here-12345
REDIS_URL=redis://localhost:6379
`;
