import { NextResponse } from "next/server";

export function ok(data, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function created(data) {
  return ok(data, 201);
}

export function fail(message, status = 400, details = null) {
  const payload = { success: false, error: message };
  if (details) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

export function handleApiError(err, fallbackMessage = "An unexpected error occurred.") {
  if (err?.name === "AuthError") {
    return fail(err.message, err.status || 401);
  }
  if (err?.name === "ZodError") {
    const firstIssue = err.issues?.[0]?.message || "Validation failed.";
    return fail(firstIssue, 400, err.flatten?.().fieldErrors || null);
  }
  if (err?.code === "P2002") {
    return fail("A record with this value already exists.", 409);
  }
  if (err?.code === "P2025") {
    return fail("Requested record was not found.", 404);
  }

  console.error("[API Error]", err?.message || err);
  return fail(fallbackMessage, 500);
}
