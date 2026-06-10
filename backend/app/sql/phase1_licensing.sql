-- Phase 1 Licensing SQL Migration

-- 1) Add wallet address to users table
ALTER TABLE users
ADD COLUMN wallet_address VARCHAR(255) NOT NULL DEFAULT '' AFTER aadhaar;

-- 2) Create creations table for issued license listings
CREATE TABLE IF NOT EXISTS creations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    blockchain_id VARCHAR(255) NOT NULL UNIQUE,
    owner_aadhaar VARCHAR(12) NOT NULL,
    license_type VARCHAR(20) NULL,
    price_eth DECIMAL(18,9) NOT NULL,
    price_inr DECIMAL(15,2) NULL,
    duration_days INT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_owner_aadhaar (owner_aadhaar),
    CONSTRAINT fk_creations_users_aadhaar
        FOREIGN KEY (owner_aadhaar)
        REFERENCES users(aadhaar)
        ON DELETE CASCADE
);

-- 3) Create licenses table for purchased licenses
CREATE TABLE IF NOT EXISTS licenses (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    creation_id BIGINT UNSIGNED NOT NULL,
    buyer_aadhaar VARCHAR(12) NOT NULL,
    seller_aadhaar VARCHAR(12) NOT NULL,
    transaction_hash VARCHAR(255) NOT NULL,
    price_eth DECIMAL(18,8) NOT NULL,
    license_type VARCHAR(50) NOT NULL,
    start_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP NULL,
    INDEX idx_licenses_buyer (buyer_aadhaar),
    INDEX idx_licenses_creation (creation_id),
    CONSTRAINT fk_licenses_creation
        FOREIGN KEY (creation_id)
        REFERENCES creations(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_licenses_buyer
        FOREIGN KEY (buyer_aadhaar)
        REFERENCES users(aadhaar)
        ON DELETE CASCADE,
    CONSTRAINT fk_licenses_seller
        FOREIGN KEY (seller_aadhaar)
        REFERENCES users(aadhaar)
        ON DELETE CASCADE
);
