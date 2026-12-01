const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

/**
 * Builds the normalized list of allowed CORS and CSRF origins,
 * supporting comma-separated CLIENT_ORIGIN values and Vercel deployment URLs.
 */
export function getAllowedOrigins(
  clientOrigin: string,
  nodeEnv: string,
  vercelHosts: readonly (string | undefined)[] = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ],
): string[] {
  const origins = new Set<string>();

  for (const entry of clientOrigin.split(',')) {
    const normalized = normalizeOrigin(entry);
    if (normalized) origins.add(normalized);
  }

  for (const rawHost of vercelHosts) {
    const host = rawHost ? normalizeOrigin(rawHost) : '';
    if (!host) continue;
    origins.add(host.startsWith('http://') || host.startsWith('https://') ? host : `https://${host}`);
  }

  if (nodeEnv !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
  }

  return Array.from(origins);
}

export function isSafeApiRequest(
  method: string,
  requestPath: string,
  headers: { origin?: string; requestedWith?: string; fetchSite?: string },
  allowedOrigins: readonly string[],
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true;
  if (method.toUpperCase() === 'POST' && requestPath === '/api/payments/webhook') return true;
  if (headers.requestedWith !== 'XMLHttpRequest') return false;
  if (headers.origin) return allowedOrigins.includes(normalizeOrigin(headers.origin));
  return headers.fetchSite !== 'cross-site';
}
