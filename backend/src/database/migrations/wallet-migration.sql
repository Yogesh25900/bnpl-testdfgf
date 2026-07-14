-- Manual SQL Migration for Wallet Feature
-- Run this if TypeORM migrations don't work

-- Create wallets table
CREATE TABLE IF NOT EXISTS `wallets` (
  `id` VARCHAR(36) PRIMARY KEY,
  `user_id` VARCHAR(36) NOT NULL,
  `balance` DECIMAL(10,2) DEFAULT 0,
  `total_topup` DECIMAL(10,2) DEFAULT 0,
  `total_spent` DECIMAL(10,2) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create payment_transactions table
CREATE TABLE IF NOT EXISTS `payment_transactions` (
  `id` VARCHAR(36) PRIMARY KEY,
  `user_id` VARCHAR(36) NOT NULL,
  `transaction_uuid` VARCHAR(100) UNIQUE NOT NULL,
  `payment_method` ENUM('esewa', 'khalti') DEFAULT 'esewa',
  `amount` DECIMAL(10,2) NOT NULL,
  `status` ENUM('initiated', 'pending', 'success', 'failed', 'cancelled') DEFAULT 'initiated',
  `esewa_transaction_id` VARCHAR(255),
  `refund_code` VARCHAR(255),
  `error_message` TEXT,
  `esewa_response` JSON,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_transaction_uuid` (`transaction_uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
