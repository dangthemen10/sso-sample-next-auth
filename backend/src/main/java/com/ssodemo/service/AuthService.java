package com.ssodemo.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.ssodemo.dto.AuthDto;
import com.ssodemo.entity.User;
import com.ssodemo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final GoogleTokenService googleTokenService;
    private final SessionService sessionService;

    /**
     * Process Google SSO login:
     * 1. Verify id_token with Google
     * 2. Look up user in DB by google_sub or email
     * 3. If found and active, create Redis session
     * 4. Return session info
     */
    public AuthDto.SsoGoogleResponse processGoogleSso(String idToken) {
        // Step 1: Verify Google id_token
        Optional<GoogleIdToken.Payload> payloadOpt = googleTokenService.verify(idToken);
        if (payloadOpt.isEmpty()) {
            throw new SecurityException("Invalid or expired Google id_token");
        }

        GoogleIdToken.Payload payload = payloadOpt.get();
        String googleSub = payload.getSubject();
        String email = payload.getEmail();
        String name = (String) payload.get("name");
        String picture = (String) payload.get("picture");

        log.info("[AuthService] SSO attempt: email={}, sub={}", email, googleSub);

        // Step 2: Find user — first by google_sub, then by email
        User user = userRepository.findByGoogleSub(googleSub)
                .or(() -> userRepository.findByEmail(email))
                .orElseThrow(() -> new UserNotRegisteredException(
                        "User with email " + email + " is not registered in this system"));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new UserNotRegisteredException("User account is deactivated");
        }

        // Update google_sub if first SSO login
        if (user.getGoogleSub() == null) {
            user.setGoogleSub(googleSub);
            userRepository.save(user);
        }

        // Step 3: Build UserInfo and create Redis session
        List<String> roles = user.getRoles().stream()
                .map(r -> r.getName())
                .toList();

        AuthDto.UserInfo userInfo = AuthDto.UserInfo.builder()
                .id(user.getId().toString())
                .email(user.getEmail())
                .name(user.getName())
                .picture(picture)
                .roles(roles)
                .build();

        String sessionId = sessionService.createSession(userInfo);

        return AuthDto.SsoGoogleResponse.builder()
                .sessionId(sessionId)
                .user(userInfo)
                .build();
    }

    /**
     * Validate an existing session cookie.
     */
    public Optional<AuthDto.UserInfo> validateSession(String sessionId) {
        AuthDto.UserInfo userInfo = sessionService.getSession(sessionId);
        if (userInfo == null) return Optional.empty();

        // Double-check user still exists and is active in DB
        boolean stillValid = userRepository.findByEmail(userInfo.getEmail())
                .map(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElse(false);

        if (!stillValid) {
            sessionService.invalidateSession(sessionId);
            return Optional.empty();
        }

        return Optional.of(userInfo);
    }

    public static class UserNotRegisteredException extends RuntimeException {
        public UserNotRegisteredException(String message) { super(message); }
    }
}
