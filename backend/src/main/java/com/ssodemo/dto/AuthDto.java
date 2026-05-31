package com.ssodemo.dto;

import lombok.*;
import java.util.List;

public class AuthDto {

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class SsoGoogleRequest {
        private String idToken;
    }

    @Getter @Setter @Builder
    public static class SsoGoogleResponse {
        private String sessionId;
        private UserInfo user;
    }

    @Getter @Setter @Builder
    public static class SessionResponse {
        private boolean authenticated;
        private UserInfo user;
    }

    @Getter @Setter @Builder @AllArgsConstructor @NoArgsConstructor
    public static class UserInfo {
        private String id;
        private String email;
        private String name;
        private String picture;
        private List<String> roles;
    }

    @Getter @Setter @Builder
    public static class ErrorResponse {
        private String error;
        private String message;
    }
}
