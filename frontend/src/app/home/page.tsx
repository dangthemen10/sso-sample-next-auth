"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface UserSession {
  id: string;
  email: string;
  name: string;
  picture?: string;
  roles: string[];
}

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // On every page load, validate be_session_id cookie via BE (Redis + DB check).
    // NextAuth JWT is NOT used here — BE Redis session is the source of truth.
    verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifySession() {
    try {
      const res = await fetch("/api/session");
      if (!res.ok) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setUser(data.user);
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/session", { method: "DELETE" });
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mb-4" />
          <p className="text-zinc-400 text-sm">Đang kiểm tra phiên đăng nhập...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] p-6">
      {/* Ambient glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-600/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] bg-violet-600/6 rounded-full blur-[100px]" />
      </div>

      <div className="relative max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <span className="text-white font-semibold">SSO Dashboard</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-400 hover:text-white border border-white/[0.08] hover:border-white/[0.15] rounded-xl transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Đăng xuất
          </button>
        </div>

        {/* Welcome card */}
        <div className="bg-gradient-to-br from-indigo-600/20 to-violet-600/10 border border-indigo-500/20 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-4">
            {user?.picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.picture} alt={user.name} className="w-16 h-16 rounded-full ring-2 ring-indigo-500/30" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-2xl font-bold">
                {user?.name?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-xl font-semibold text-white">Xin chào, {user?.name}!</h2>
              <p className="text-zinc-400 text-sm mt-0.5">{user?.email}</p>
              <div className="flex gap-1.5 mt-2">
                {user?.roles?.map((role) => (
                  <span key={role} className="px-2 py-0.5 text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* User scope info */}
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
          Thông tin Session & Scope
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
          <InfoCard label="User ID" value={user?.id ?? "—"} icon="🪪" mono />
          <InfoCard label="Email" value={user?.email ?? "—"} icon="✉️" />
          <InfoCard label="Họ tên" value={user?.name ?? "—"} icon="👤" />
          <InfoCard label="Vai trò" value={user?.roles?.join(", ") ?? "—"} icon="🛡️" />
        </div>

        {/* Auth flow steps */}
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
          Luồng xác thực đã thực hiện
        </h3>
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-5">
          <ol className="space-y-3">
            {[
              { step: "1", label: "Browser → Next.js", desc: "GET /api/session — kiểm tra be_session_id cookie" },
              { step: "2", label: "Next.js → Spring Boot", desc: "Proxy GET /api/auth/session với cookie be_session_id" },
              { step: "3", label: "Spring Boot → Redis", desc: "Đọc session từ Redis, verify user còn active trong DB" },
              { step: "4", label: "User click Login with Google", desc: "NextAuth khởi động OAuth flow, redirect sang Google" },
              { step: "5", label: "Google → NextAuth signIn callback", desc: "Server nhận id_token, gọi Spring Boot POST /api/auth/sso/google với HMAC" },
              { step: "6", label: "Spring Boot → Redis", desc: "Verify id_token với Google API, check DB, lưu session vào Redis" },
              { step: "7", label: "NextAuth set cookie", desc: "Server set HttpOnly be_session_id cookie → redirect /home" },
            ].map(({ step, label, desc }) => (
              <li key={step} className="flex gap-3 items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center justify-center">
                  {step}
                </span>
                <div>
                  <span className="text-sm font-medium text-zinc-200">{label}</span>
                  <span className="text-sm text-zinc-500"> — {desc}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  );
}

function InfoCard({ label, value, icon, mono }: { label: string; value: string; icon: string; mono?: boolean }) {
  return (
    <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-4">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-base">{icon}</span>
        <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-sm text-zinc-200 truncate ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
    </div>
  );
}
