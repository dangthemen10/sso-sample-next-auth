import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import type { NextAuthConfig } from "next-auth";
import { exchangeGoogleToken } from "@/lib/backend";
import { cookies } from "next/headers";

export const authConfig: NextAuthConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: { scope: "openid email profile" },
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    /**
     * signIn — fires server-side immediately after Google returns tokens.
     *
     * This is the ONLY place NextAuth is used for real logic:
     *   1. Grab id_token from Google
     *   2. Call Spring Boot (HMAC-signed) → verify token, check DB, create Redis session
     *   3. Set HttpOnly be_session_id cookie
     *   4. return true → NextAuth redirects to callbackUrl
     *
     * After this point NextAuth is done. All subsequent auth uses be_session_id ↔ Redis.
     */
    async signIn({ account }) {
      if (account?.provider !== "google") return true;

      const idToken = account.id_token;
      if (!idToken) {
        console.error("[NextAuth signIn] Google did not return id_token");
        return "/login?error=NoIdToken";
      }

      const internalSecret = process.env.INTERNAL_API_SECRET;
      if (!internalSecret) {
        console.error("[NextAuth signIn] INTERNAL_API_SECRET not configured");
        return false;
      }

      const result = await exchangeGoogleToken(idToken, internalSecret);
      if (!result) {
        return "/login?error=UserNotRegistered";
      }

      // Write be_session_id as HttpOnly cookie — this is the only session artifact
      const cookieStore = await cookies();
      cookieStore.set("be_session_id", result.sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8,
      });

      return true;
    },

    /**
     * Returning null from the jwt callback tells NextAuth v5 NOT to persist
     * any session token cookie (next-auth.session-token).
     * NextAuth has already done its job (OAuth flow + signIn callback).
     * We have no use for its JWT.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async jwt(_params) {
      return null;
    },
  },

  session: { strategy: "jwt" },
};

export const { handlers, signIn, signOut, auth } = NextAuth(authConfig);
