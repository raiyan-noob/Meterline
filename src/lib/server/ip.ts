import "server-only";

const MAX_IP_LENGTH = 64;

function firstForwardedIp(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const first = headerValue.split(",")[0]?.trim();
  if (!first) return null;
  return first.slice(0, MAX_IP_LENGTH);
}

/**
 * Extract the visitor's IP address from standard Vercel / reverse-proxy headers.
 * Never throws; returns "unknown" if no forwarding headers are present.
 */
export function getClientIp(request: Request): string {
  return (
    firstForwardedIp(request.headers.get("x-vercel-forwarded-for")) ??
    firstForwardedIp(request.headers.get("x-forwarded-for")) ??
    firstForwardedIp(request.headers.get("x-real-ip")) ??
    "unknown"
  );
}
