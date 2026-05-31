package com.ssodemo.service;

import com.ssodemo.dto.AuthDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class SessionService {

    private static final String SESSION_PREFIX = "session:";

    private final RedisTemplate<String, Object> redisTemplate;

    @Value("${app.session.ttl-hours:8}")
    private long sessionTtlHours;

    /**
     * Create a new session for the user and store it in Redis.
     * @return the generated sessionId
     */
    public String createSession(AuthDto.UserInfo userInfo) {
        String sessionId = UUID.randomUUID().toString();
        String key = SESSION_PREFIX + sessionId;
        redisTemplate.opsForValue().set(key, userInfo, sessionTtlHours, TimeUnit.HOURS);
        log.debug("[Session] Created session={} for user={}", sessionId, userInfo.getEmail());
        return sessionId;
    }

    /**
     * Retrieve user info from Redis by sessionId.
     */
    public AuthDto.UserInfo getSession(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return null;
        Object value = redisTemplate.opsForValue().get(SESSION_PREFIX + sessionId);
        if (value instanceof AuthDto.UserInfo userInfo) {
            // Sliding expiry: refresh TTL on each access
            redisTemplate.expire(SESSION_PREFIX + sessionId, sessionTtlHours, TimeUnit.HOURS);
            return userInfo;
        }
        return null;
    }

    /**
     * Invalidate (delete) a session from Redis.
     */
    public void invalidateSession(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return;
        redisTemplate.delete(SESSION_PREFIX + sessionId);
        log.debug("[Session] Invalidated session={}", sessionId);
    }
}
