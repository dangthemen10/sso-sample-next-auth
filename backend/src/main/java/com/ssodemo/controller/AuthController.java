package com.ssodemo.controller;

import com.ssodemo.dto.AuthDto;
import com.ssodemo.security.HmacValidator;
import com.ssodemo.service.AuthService;
import com.ssodemo.service.SessionService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String SESSION_COOKIE = "be_session_id";

    private final AuthService authService;
    private final SessionService sessionService;
    private final HmacValidator hmacValidator;

    /**
     * POST /api/auth/sso/google
     *
     * Accepts a Google id_token from the Next.js FE.
     * Protected by HMAC-SHA256 signature to prevent spoofed requests.
     */
    @PostMapping("/sso/google")
    public ResponseEntity<?> googleSso(
            @RequestHeader(value = "X-Request-Timestamp", required = false) String timestamp,
            @RequestHeader(value = "X-Request-Signature", required = false) String signature,
            @RequestBody AuthDto.SsoGoogleRequest request) {

        // Validate HMAC signature
        if (!hmacValidator.isValid(timestamp, signature, request.getIdToken())) {
            log.warn("[AuthController] HMAC validation failed");
            return ResponseEntity.status(401).body(
                    AuthDto.ErrorResponse.builder()
                            .error("UNAUTHORIZED")
                            .message("Invalid or expired request signature")
                            .build()
            );
        }

        try {
            AuthDto.SsoGoogleResponse response = authService.processGoogleSso(request.getIdToken());
            return ResponseEntity.ok(response);
        } catch (AuthService.UserNotRegisteredException e) {
            log.warn("[AuthController] User not registered: {}", e.getMessage());
            return ResponseEntity.status(403).body(
                    AuthDto.ErrorResponse.builder()
                            .error("USER_NOT_REGISTERED")
                            .message(e.getMessage())
                            .build()
            );
        } catch (SecurityException e) {
            log.warn("[AuthController] Security error: {}", e.getMessage());
            return ResponseEntity.status(401).body(
                    AuthDto.ErrorResponse.builder()
                            .error("INVALID_TOKEN")
                            .message(e.getMessage())
                            .build()
            );
        }
    }

    /**
     * GET /api/auth/session
     *
     * Validates the be_session_id cookie against Redis + DB.
     */
    @GetMapping("/session")
    public ResponseEntity<?> getSession(HttpServletRequest request) {
        String sessionId = extractSessionCookie(request);
        if (sessionId == null) {
            return ResponseEntity.status(401).body(
                    AuthDto.SessionResponse.builder().authenticated(false).build());
        }

        Optional<AuthDto.UserInfo> userOpt = authService.validateSession(sessionId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).body(
                    AuthDto.SessionResponse.builder().authenticated(false).build());
        }

        return ResponseEntity.ok(
                AuthDto.SessionResponse.builder()
                        .authenticated(true)
                        .user(userOpt.get())
                        .build()
        );
    }

    /**
     * POST /api/auth/logout
     *
     * Invalidates the Redis session.
     */
    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        String sessionId = extractSessionCookie(request);
        if (sessionId != null) {
            sessionService.invalidateSession(sessionId);
        }
        // Clear cookie from BE side too
        Cookie cookie = new Cookie(SESSION_COOKIE, "");
        cookie.setMaxAge(0);
        cookie.setPath("/");
        response.addCookie(cookie);
        return ResponseEntity.ok().build();
    }

    private String extractSessionCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        return Arrays.stream(cookies)
                .filter(c -> SESSION_COOKIE.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }
}
