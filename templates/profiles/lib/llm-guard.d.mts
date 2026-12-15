export function wrapUntrusted(label: string, text: unknown): string;
export function fetchWithTimeout(
  url: string | URL,
  init?: RequestInit,
  options?: { timeoutMs?: number; fetchImpl?: typeof fetch },
): Promise<Response>;
export function logCost(entry: Record<string, unknown>, file?: string): void;
