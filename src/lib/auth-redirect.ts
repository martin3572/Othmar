const INTERNAL_ORIGIN = "http://othmar.local";

export function safeInternalPath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/")) return null;

  try {
    const destination = new URL(value, INTERNAL_ORIGIN);
    if (destination.origin !== INTERNAL_ORIGIN) return null;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}
