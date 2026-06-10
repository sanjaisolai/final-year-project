import os
from contextlib import contextmanager

import mysql.connector
from mysql.connector import Error


MYSQL_CONFIG = {
    "host": os.getenv("MYSQL_HOST", "localhost"),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", "Sansol@07112004"),
    "database": os.getenv("MYSQL_DATABASE", "ipr_db"),
}


def get_connection():
    """Create a new MySQL connection using environment-driven config."""
    return mysql.connector.connect(**MYSQL_CONFIG)


@contextmanager
def db_cursor(dictionary: bool = True):
    """Provide a transactional DB cursor with safe commit/rollback handling."""
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=dictionary)
        yield connection, cursor
        connection.commit()
    except Error:
        if connection:
            connection.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


def init_db() -> None:
    """Create required tables when they do not exist."""
    create_users_table = """
    CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        aadhaar VARCHAR(12) NOT NULL UNIQUE,
        wallet_address VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL,
        blockchain_ids TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """

    add_wallet_address_column = """
    ALTER TABLE users
    ADD COLUMN wallet_address VARCHAR(255) NOT NULL DEFAULT '' AFTER aadhaar;
    """

    create_creations_table = """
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """

    alter_creations_blockchain_type = """
    ALTER TABLE creations
    MODIFY COLUMN blockchain_id VARCHAR(255) NOT NULL;
    """

    add_creations_blockchain_unique = """
    ALTER TABLE creations
    ADD UNIQUE KEY uq_creations_blockchain_id (blockchain_id);
    """

    alter_creations_license_type = """
    ALTER TABLE creations
    MODIFY COLUMN license_type VARCHAR(20) NULL;
    """

    alter_creations_price_eth = """
    ALTER TABLE creations
    MODIFY COLUMN price_eth DECIMAL(18,9) NOT NULL;
    """

    add_creations_price_inr = """
    ALTER TABLE creations
    ADD COLUMN price_inr DECIMAL(15,2) NULL AFTER price_eth;
    """

    create_licenses_table = """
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """

    with db_cursor(dictionary=False) as (_, cursor):
        cursor.execute(create_users_table)
        try:
            cursor.execute(add_wallet_address_column)
        except Error:
            # Ignore "duplicate column" errors for existing deployments.
            pass
        cursor.execute(create_creations_table)
        for stmt in (
            alter_creations_blockchain_type,
            add_creations_blockchain_unique,
            alter_creations_license_type,
            alter_creations_price_eth,
            add_creations_price_inr,
        ):
            try:
                cursor.execute(stmt)
            except Error:
                # Ignore migration idempotency and compatibility errors.
                pass
        cursor.execute(create_licenses_table)
