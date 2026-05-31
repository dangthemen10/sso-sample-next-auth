const BE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://backend:8080";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  picture?: string;
  roles: string[];
}

export interface BackendSession {
  sessionId: string;
  user: UserSession;
}

/**
 * Check active session with the backend (GET /api/auth/session).
 * The backend reads the session-id cookie and validates it against Redis + DB.
 */
export async function checkBackendSession(
  cookieHeader?: string
): Promise<UserSession | null> {
  try {
    const res = await fetch(`${BE_URL}/api/auth/session`, {
      method: "GET",
      headers: {
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.user ?? null;
  } catch {
    return null;
  }
}

/**
 * Exchange Google id_token with the backend to create a stateful session.
 * A HMAC signature is added so the BE can verify the request came from our FE.
 */
export async function exchangeGoogleToken(
  idToken: string,
  internalSecret: string
): Promise<{ sessionId: string; user: UserSession } | null> {
  // Build HMAC-SHA256 signature: sign(timestamp + ":" + idToken, internalSecret)
  const timestamp = Date.now().toString();
  const encoder = new TextEncoder();
  const keyData = encoder.encode(internalSecret);
  const msgData = encoder.encode(`${timestamp}:${idToken}`);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
  const signature = Buffer.from(sigBuf).toString("hex");

  try {
    const res = await fetch(`${BE_URL}/api/auth/sso/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-Timestamp": timestamp,
        "X-Request-Signature": signature,
      },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("[SSO exchange] Backend error:", res.status, err);
      return null;
    }

    return await res.json();
  } catch (e) {
    console.error("[SSO exchange] Network error:", e);
    return null;
  }
}
