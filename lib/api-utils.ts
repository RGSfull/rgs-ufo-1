import { NextResponse } from "next/server";

export function okJson(payload: any = { ok: true }) {
  return NextResponse.json(payload);
}

export function errorJson(message = "error", status = 500) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function safeCall<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    // swallow and return fallback to keep APIs safe
    console.warn("safeCall error:", e);
    return fallback;
  }
}
