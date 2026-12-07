import { NextResponse } from "next/server";

/** Standard JSON success response. */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

/** Standard JSON error response. */
export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

/** Wrap an async route handler so thrown errors become 500 JSON responses. */
export function handler<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>
) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected server error";
      console.error("[api] handler error:", err);
      return fail(message, 500);
    }
  };
}
