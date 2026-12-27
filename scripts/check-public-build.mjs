import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnv } from 'vite';

// Never print matching values or file contents in deployment logs.
const env = loadEnv('production', process.cwd(), '');
const credentials = Object.entries(env)
  .filter(([key, value]) => /(?:ACCESS_TOKEN|API_KEY|PRIVATE_KEY|PASSWORD|SECRET|AUTH_TOKEN|ID_TOKEN)$/i.test(key) && value.length >= 12)
  .map(([, value]) => value);
const secretPattern = /INSTAGRAM_ACCESS_TOKEN|-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\b(?:github_pat_|gh[pousr]_|AKIA|AIza|sk_live_|vcp_|IGQV|IGAA)[\w-]{16,}/;
const files = readdirSync('dist', { recursive: true, withFileTypes: true });
for (const file of files) {
  if (!file.isFile()) continue;
  if (/^(?:\.env|\.npmrc)|\.(?:map|key|pem|p12|pfx)$/i.test(file.name)) {
    throw new Error('Archivo de configuración, clave o mapa de código en dist/.');
  }
  const bytes = readFileSync(join(file.parentPath, file.name));
  if (credentials.some((value) => bytes.includes(value)) || secretPattern.test(bytes.toString('latin1'))) {
    throw new Error('Posible credencial en dist/. Revisa los archivos públicos antes de publicar.');
  }
}

// The browser normalizes CRLF before checking hashes of inline scripts.
const html = readFileSync('dist/index.html', 'utf8').replace(/\r\n/g, '\n');
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const headers = config.headers.find(({ source }) => source === '/(.*)').headers;
const policy = headers.find(({ key }) => key === 'Content-Security-Policy').value;
for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const hash = createHash('sha256').update(code).digest('base64');
  if (!policy.includes("'sha256-" + hash + "'")) {
    throw new Error('El script de inicio no coincide con la política de seguridad de vercel.json.');
  }
}
console.log('Comprobación de archivos públicos y política de scripts superada.');
