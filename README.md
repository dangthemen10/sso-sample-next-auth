# SSO Demo — Next.js 16 + Spring Boot + Redis (Stateful)

Dự án demo kiểm chứng khả thi (PoC) cho luồng **Login with Google** sử dụng:

- **Frontend**: Next.js 16 (App Router) + NextAuth v5 beta
- **Backend**: Spring Boot 3.3 (Java 21)
- **Session Store**: Redis (stateful)
- **Database**: MySQL 8.4
- **Container**: Docker Compose

---

## Kiến trúc tổng thể

```
Browser
  │
  ├─[1] GET /api/session ──────────────────────────────────────────────►  Next.js
  │                                                                         │  GET /api/auth/session (cookie: be_session_id)
  │                                                                         └──────────────────────────────────────► Spring Boot
  │                                                                                                                      │  Redis: get("session:<id>")
  │                                                                                                                      │  DB: check user active
  │
  ├─[2] Click "Login with Google" ───────────────────────────────────►  NextAuth → Google OAuth
  │         Google returns id_token to NextAuth (JWT session, 5 min)
  │
  ├─[3] POST /api/sso/callback ──────────────────────────────────────►  Next.js (Server Route)
  │         Reads id_token from NextAuth session
  │         Computes HMAC-SHA256(secret, "timestamp:idToken")
  │         POST /api/auth/sso/google  ──────────────────────────────► Spring Boot
  │                                                                         │  Verifies HMAC + timestamp freshness
  │                                                                         │  Verifies id_token with Google APIs
  │                                                                         │  DB: find user by google_sub/email
  │                                                                         │  Redis: set("session:<uuid>", UserInfo, TTL=8h)
  │                                                                         └──► Returns { sessionId, user }
  │         Sets HttpOnly cookie: be_session_id=<sessionId>
  │
  └─[4] Access /home ─────────────────────────────────────────────────►  Authenticated ✓
```

### Bảo mật API POST

Để ngăn chặn tấn công giả mạo request đến `POST /api/auth/sso/google`:

| Cơ chế | Mô tả |
|--------|-------|
| **HMAC-SHA256** | FE ký `timestamp + ":" + idToken` bằng shared secret. BE verify trước khi xử lý |
| **Timestamp window** | Request phải được gửi trong vòng **30 giây** — ngăn replay attack |
| **Google verification** | BE tự verify id_token trực tiếp với Google API — không tin tưởng FE |
| **User whitelist** | Chỉ email có trong DB mới được tạo session |
| **Constant-time compare** | HMAC so sánh bằng constant-time để tránh timing attack |

---

## Setup nhanh

### 1. Tạo Google OAuth Credentials

1. Vào [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Tạo **OAuth 2.0 Client ID** (loại Web application)
3. Thêm Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy Client ID và Client Secret

### 2. Cấu hình environment

```bash
cp .env.example .env
```

Điền vào `.env`:
```env
GOOGLE_CLIENT_ID=<your-client-id>
GOOGLE_CLIENT_SECRET=<your-client-secret>
AUTH_SECRET=$(openssl rand -base64 32)
INTERNAL_API_SECRET=$(openssl rand -hex 32)
```

### 3. Thêm email của bạn vào seed data

Sửa `mysql/init.sql` — thay `user1@example.com` bằng email Google account của bạn:
```sql
INSERT IGNORE INTO users (email, name, is_active) VALUES
    ('your.email@gmail.com', 'Your Name', 1);
```

### 4. Chạy

```bash
docker compose up --build
```

Truy cập: **http://localhost:3000**

---

## Cấu trúc dự án

```
sso-project/
├── docker-compose.yml
├── .env.example
├── mysql/
│   └── init.sql              # Schema + seed data
├── frontend/                  # Next.js 16
│   ├── src/
│   │   ├── auth/index.ts     # NextAuth v5 config (Google provider)
│   │   ├── lib/backend.ts    # BE API client + HMAC signing
│   │   └── app/
│   │       ├── login/        # Login page (UI + Google SSO)
│   │       ├── home/         # Protected home page (user scope)
│   │       └── api/
│   │           ├── auth/[...nextauth]/  # NextAuth handler
│   │           ├── sso/callback/        # Token exchange endpoint
│   │           └── session/             # Session check/logout proxy
│   └── Dockerfile
└── backend/                   # Spring Boot
    ├── src/main/java/com/ssodemo/
    │   ├── controller/AuthController.java
    │   ├── service/
    │   │   ├── AuthService.java          # SSO logic + DB check
    │   │   ├── GoogleTokenService.java   # Google id_token verification
    │   │   └── SessionService.java       # Redis session management
    │   ├── security/HmacValidator.java   # HMAC-SHA256 request validation
    │   ├── entity/                        # User, Role JPA entities
    │   └── config/                        # Redis, CORS config
    └── Dockerfile
```

---

## API Endpoints

### Backend (Spring Boot)

| Method | Path | Mô tả |
|--------|------|-------|
| `POST` | `/api/auth/sso/google` | Nhận id_token, verify, tạo Redis session |
| `GET`  | `/api/auth/session`    | Validate be_session_id cookie |
| `POST` | `/api/auth/logout`     | Xoá session khỏi Redis |

### Frontend (Next.js)

| Method | Path | Mô tả |
|--------|------|-------|
| `POST` | `/api/sso/callback` | Đọc NextAuth JWT, exchange với BE |
| `GET`  | `/api/session`      | Proxy kiểm tra BE session |
| `DELETE` | `/api/session`    | Logout + xoá cookie |

---

## Mở rộng

- **Microsoft SSO**: Thêm `MicrosoftEntraID` provider vào NextAuth config, tạo endpoint tương tự
- **Refresh token**: Mở rộng `SessionService` để hỗ trợ sliding window hoặc refresh
- **Rate limiting**: Thêm Spring Boot Rate Limiter vào `/api/auth/sso/google`
- **Audit log**: Thêm bảng `login_events` để log mọi SSO attempt

