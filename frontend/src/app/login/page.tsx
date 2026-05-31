'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';

const ERROR_MESSAGES: Record<string, string> = {
  UserNotRegistered:
    'Tài khoản Google của bạn chưa được cấp quyền truy cập hệ thống.',
  NoIdToken: 'Google không trả về token hợp lệ. Vui lòng thử lại.',
  OAuthSignin: 'Không thể kết nối đến Google. Vui lòng thử lại.',
  OAuthCallback: 'Lỗi trong quá trình xác thực. Vui lòng thử lại.',
  Default: 'Đăng nhập thất bại. Vui lòng thử lại.',
};

// 1. Tách toàn bộ nội dung sử dụng useSearchParams vào một component con
function LoginContent() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get('error');
  const errorMessage = errorCode
    ? (ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.Default)
    : null;

  const [loading, setLoading] = useState<'google' | 'microsoft' | null>(null);

  async function handleGoogleLogin() {
    setLoading('google');
    // NextAuth handles the full OAuth flow.
    // After Google returns, the signIn callback in auth/index.ts fires server-side:
    //   → verifies id_token, calls BE, creates Redis session, sets be_session_id cookie
    //   → NextAuth then redirects to callbackUrl (/home)
    await signIn('google', { callbackUrl: '/home' });
    // Note: execution doesn't continue here — page navigates away
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-4">
      {/* Ambient glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/3 w-[400px] h-[400px] bg-violet-600/8 rounded-full blur-[100px]" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 mb-4 shadow-lg shadow-indigo-500/30">
            <svg
              className="w-7 h-7 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
              />
            </svg>
          </div>
          <h1
            className="text-2xl font-semibold text-white tracking-tight"
            style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Chào mừng trở lại
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5">
            Đăng nhập để tiếp tục sử dụng hệ thống
          </p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-8 backdrop-blur-sm shadow-2xl">
          {/* Standard login — UI only, chưa implement */}
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                placeholder="name@company.com"
                disabled
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-3 text-sm text-zinc-300 placeholder-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                Mật khẩu
              </label>
              <input
                type="password"
                placeholder="••••••••"
                disabled
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-3 text-sm text-zinc-300 placeholder-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            <button
              disabled
              className="w-full bg-indigo-600/30 text-white/40 rounded-xl py-3 text-sm font-medium cursor-not-allowed">
              Đăng nhập
            </button>
            <p className="text-center text-xs text-zinc-600">
              (Đăng nhập thường — chưa triển khai)
            </p>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/[0.07]" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 text-xs text-zinc-600 bg-[#0d0d14]">
                Hoặc tiếp tục với
              </span>
            </div>
          </div>

          {/* SSO Buttons */}
          <div className="space-y-3">
            {/* Google SSO — fully functional */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading !== null}
              className="group w-full flex items-center justify-center gap-3 bg-white hover:bg-zinc-50 text-zinc-800 font-medium rounded-xl py-3 px-4 text-sm transition-all shadow-sm hover:shadow-md disabled:opacity-70 disabled:cursor-not-allowed">
              {loading === 'google' ? (
                <svg
                  className="w-4 h-4 animate-spin text-zinc-400"
                  viewBox="0 0 24 24"
                  fill="none">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
              ) : (
                <GoogleIcon />
              )}
              {loading === 'google'
                ? 'Đang chuyển hướng...'
                : 'Đăng nhập với Google'}
            </button>

            {/* Microsoft — UI only */}
            <button
              disabled
              className="w-full flex items-center justify-center gap-3 bg-white/[0.04] border border-white/[0.1] text-zinc-500 font-medium rounded-xl py-3 px-4 text-sm cursor-not-allowed opacity-50">
              <MicrosoftIcon />
              Đăng nhập với Microsoft (chưa triển khai)
            </button>
          </div>

          {/* Error from NextAuth redirect */}
          {errorMessage && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400 text-center">
              {errorMessage}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-zinc-700 mt-6">
          © 2025 SSO Demo · Next.js 16 + Spring Boot + Redis
        </p>
      </div>
    </main>
  );
}

// 2. Export component chính được bọc trong Suspense
export default function LoginPage() {
  return (
    // Fallback UI hiển thị nền tối tương tự để tránh chớp màn hình trắng khi tải
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
          <div className="text-zinc-500 text-sm">Đang tải...</div>
        </div>
      }>
      <LoginContent />
    </Suspense>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 21 21">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}
