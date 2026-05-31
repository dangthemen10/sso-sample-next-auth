-- ============================================================
-- SSO Demo Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS sso_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sso_demo;

-- --------------------------------------------------------
-- roles
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    name       VARCHAR(50)   NOT NULL UNIQUE,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    email       VARCHAR(255)  NOT NULL UNIQUE,
    name        VARCHAR(255)  NOT NULL,
    picture_url VARCHAR(500),
    google_sub  VARCHAR(255)  UNIQUE,
    is_active   TINYINT(1)    NOT NULL DEFAULT 1,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_users_email (email),
    INDEX idx_users_google_sub (google_sub)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- user_roles (join table)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
    user_id  BIGINT NOT NULL,
    role_id  BIGINT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Seed Data
-- ============================================================

-- Roles
INSERT IGNORE INTO roles (name) VALUES
    ('ROLE_USER'),
    ('ROLE_ADMIN'),
    ('ROLE_MANAGER');

-- Demo users (google_sub is NULL until they first log in via Google SSO)
-- Replace email values with real Google accounts for testing
INSERT IGNORE INTO users (email, name, is_active) VALUES
    ('admin@example.com',   'Admin User',    1),
    ('manager@example.com', 'Manager User',  1),
    ('phdang300797@gmail.com',   'Jansen', 1),
    ('user2@example.com',   'Demo User Two', 1),
    ('inactive@example.com','Inactive User', 0);  -- deactivated account

-- Assign roles
-- admin gets ROLE_ADMIN + ROLE_USER
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u JOIN roles r ON r.name IN ('ROLE_ADMIN','ROLE_USER')
WHERE u.email = 'admin@example.com';

-- manager gets ROLE_MANAGER + ROLE_USER
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u JOIN roles r ON r.name IN ('ROLE_MANAGER','ROLE_USER')
WHERE u.email = 'manager@example.com';

-- regular users get ROLE_USER
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u JOIN roles r ON r.name = 'ROLE_USER'
WHERE u.email IN ('user1@example.com','user2@example.com');
