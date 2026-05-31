import { NextRequest, NextResponse } from "next/server";
import { checkBackendSession } from "@/lib/backend";

/**
 * GET /api/session
 * Server-side proxy: reads be_session_id cookie from browser and
 * asks the backend to validate it.
 */
export async function GET(req: NextRequest) {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const user = await checkBackendSession(cookieHeader);

  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({ authenticated: true, user });
}

/**
 * DELETE /api/session
 * Logout: clear the be_session_id cookie and call BE to invalidate Redis session.
 */
export async function DELETE(req: NextRequest) {
  const BE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://backend:8080";
  const cookieHeader = req.headers.get("cookie") ?? "";

  // Tell backend to invalidate session in Redis
  await fetch(`${BE_URL}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  }).catch(() => {});

  const response = NextResponse.json({ success: true });
  response.cookies.set("be_session_id", "", { maxAge: 0, path: "/" });
  return response;
}
