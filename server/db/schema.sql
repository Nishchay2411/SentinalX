-- =====================================================================
-- SentinalX — MySQL Schema
-- =====================================================================
-- This file is split into two parts:
--
--   1. CORE SCHEMA   — exactly the five tables from the project spec,
--                       unmodified.
--   2. EXTENSIONS     — a few nullable columns + one helper table that
--                       are NOT in the original spec, added only
--                       because the UI requirements (battery %, SIM
--                       status, network type, repeated-wrong-PIN /
--                       SIM-change alerting) need somewhere to read
--                       and write that data from. Everything here is
--                       additive and backwards compatible — none of
--                       the original columns were changed or removed.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS sentinalx
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sentinalx;

-- =====================================================================
-- 1. CORE SCHEMA (verbatim from spec)
-- =====================================================================

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  device_name VARCHAR(100),
  device_token VARCHAR(255) UNIQUE NOT NULL,
  fcm_token VARCHAR(255),
  status ENUM('online','offline') DEFAULT 'offline',
  last_seen TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES devices(id),
  INDEX idx_device_time (device_id, timestamp)
);

CREATE TABLE IF NOT EXISTS commands (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  type ENUM('alarm','lock','wipe','camera','mic') NOT NULL,
  status ENUM('pending','executed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES devices(id)
);

CREATE TABLE IF NOT EXISTS alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  type VARCHAR(50),
  message VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- =====================================================================
-- 2. EXTENSIONS (beyond spec — additive only)
-- =====================================================================

-- Telemetry needed by the "Device info card" (battery %, SIM status,
-- network) and by the auto-alert rules (wrong PIN x3, SIM change).
-- All nullable / defaulted so existing inserts that only set the
-- original columns keep working unchanged.
--
-- NOTE: this script is meant to be run once against a fresh database
-- (it follows straight on from the CREATE TABLE IF NOT EXISTS above).
-- "IF NOT EXISTS" on ADD COLUMN/ADD INDEX requires MySQL 8.0.29+; if
-- you're on an older server, or re-running this against a database
-- that already has these columns, drop the "IF NOT EXISTS" or check
-- information_schema.columns first.
ALTER TABLE devices
  ADD COLUMN IF NOT EXISTS battery_level   INT NULL,
  ADD COLUMN IF NOT EXISTS sim_status      ENUM('active','removed','changed') DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS sim_serial      VARCHAR(64) NULL,
  ADD COLUMN IF NOT EXISTS network_type    VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS home_latitude   DECIMAL(10,8) NULL,
  ADD COLUMN IF NOT EXISTS home_longitude  DECIMAL(11,8) NULL,
  ADD COLUMN IF NOT EXISTS failed_pin_attempts INT NOT NULL DEFAULT 0;

-- Helpful index for the very common "latest location per device" query.
ALTER TABLE locations
  ADD INDEX IF NOT EXISTS idx_device_id (device_id);

-- =====================================================================
-- Seed data (optional — handy for local development only)
-- =====================================================================
-- Password for the seed user below is "Password123!" (bcrypt hash).
-- INSERT INTO users (name, email, password_hash) VALUES
--   ('Demo User', 'demo@sentinalx.app', '$2a$10$replace.with.real.bcrypt.hash');
