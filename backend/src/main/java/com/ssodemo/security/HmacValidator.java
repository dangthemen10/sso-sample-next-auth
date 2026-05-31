package com.ssodemo.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

/**
 * Validates HMAC-SHA256 signatures sent by the Next.js frontend.
 *
 * The FE computes: HMAC-SHA256(key=INTERNAL_API_SECRET, msg="timestamp:idToken")
 * and sends it via X-Request-Signature header alongside X-Request-Timestamp.
 *
 * This prevents:
 *  1. Replay attacks — timestamp must be within tolerance window
 *  2. Forged requests — attacker must know the shared secret
 */
@Slf4j
@Component
public class HmacValidator {

    @Value("${app.internal-api-secret}")
    private String internalApiSecret;

    @Value("${app.hmac-timestamp-tolerance:30}")
    private long timestampToleranceSeconds;

    /**
     * @param timestamp  Value from X-Request-Timestamp header (epoch millis)
     * @param signature  Value from X-Request-Signature header (hex-encoded HMAC)
     * @param idToken    The id_token body payload
     * @return true if signature is valid and timestamp is fresh
     */
    public boolean isValid(String timestamp, String signature, String idToken) {
        if (timestamp == null || signature == null || idToken == null) {
            log.warn("[HMAC] Missing header(s): timestamp={}, signature={}", timestamp, signature);
            return false;
        }

        // 1. Timestamp freshness check
        try {
            long ts = Long.parseLong(timestamp);
            long nowMillis = System.currentTimeMillis();
            long diffSeconds = Math.abs(nowMillis - ts) / 1000;
            if (diffSeconds > timestampToleranceSeconds) {
                log.warn("[HMAC] Timestamp too old: diff={}s tolerance={}s", diffSeconds, timestampToleranceSeconds);
                return false;
            }
        } catch (NumberFormatException e) {
            log.warn("[HMAC] Invalid timestamp format: {}", timestamp);
            return false;
        }

        // 2. Compute expected HMAC
        try {
            String message = timestamp + ":" + idToken;
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec keySpec = new SecretKeySpec(
                    internalApiSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(keySpec);
            byte[] hmacBytes = mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
            String expected = HexFormat.of().formatHex(hmacBytes);

            // Constant-time comparison to prevent timing attacks
            boolean match = constantTimeEquals(expected, signature.toLowerCase());
            if (!match) {
                log.warn("[HMAC] Signature mismatch");
            }
            return match;
        } catch (Exception e) {
            log.error("[HMAC] Error computing HMAC", e);
            return false;
        }
    }

    /** Constant-time string comparison to mitigate timing attacks */
    private boolean constantTimeEquals(String a, String b) {
        if (a.length() != b.length()) return false;
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            diff |= a.charAt(i) ^ b.charAt(i);
        }
        return diff == 0;
    }
}
