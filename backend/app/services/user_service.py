import json
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
from urllib.error import URLError
from urllib.request import urlopen

from mysql.connector import Error

from app.database import db_cursor
from app.models.user_model import UserRecord
from app.schemas.user_schema import (
    AddCreationRequest,
    ActivateListingRequest,
    BuyLicenseRequest,
    CreationIdsResponse,
    CreateLicenseListingRequest,
    DeactivateListingRequest,
    LicenseListingsEnvelope,
    LicenseListingResponse,
    MyPurchasedLicensesRequest,
    PurchasedLicenseResponse,
    PurchasedLicensesEnvelope,
    GetCreationIdsRequest,
    LoginRequest,
    MyIssuedLicensesRequest,
    MarketplaceListingResponse,
    SignupRequest,
    UpdateLicenseListingRequest,
    UserResponse,
)
from app.utils.security import hash_password, verify_password


@dataclass
class ServiceError(Exception):
    status_code: int
    detail: str


COINGECKO_ETH_INR_URL = "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=inr"


def _fetch_eth_inr_rate() -> Decimal:
    try:
        with urlopen(COINGECKO_ETH_INR_URL, timeout=10) as response:
            payload = json.loads(response.read().decode("utf-8"))

        rate_value = payload.get("ethereum", {}).get("inr")
        if rate_value is None:
            raise ServiceError(status_code=500, detail="Unable to fetch ETH/INR rate from CoinGecko.")

        rate = Decimal(str(rate_value))
        if rate <= 0:
            raise ServiceError(status_code=500, detail="Received invalid ETH/INR conversion rate.")
        return rate
    except ServiceError:
        raise
    except (URLError, TimeoutError, ValueError, json.JSONDecodeError):
        raise ServiceError(status_code=500, detail="Failed to convert INR to ETH. Pricing service unavailable.")


def _convert_inr_to_eth(price_inr: float) -> Decimal:
    inr_rate = _fetch_eth_inr_rate()
    inr_value = Decimal(str(price_inr))
    if inr_value <= 0:
        raise ServiceError(status_code=400, detail="price_inr must be greater than 0.")

    eth_value = (inr_value / inr_rate).quantize(Decimal("0.000000001"), rounding=ROUND_HALF_UP)
    return eth_value


def _get_user_row_by_aadhaar(cursor, aadhaar: str):
    cursor.execute(
        "SELECT id, name, email, aadhaar, wallet_address, password, blockchain_ids FROM users WHERE aadhaar = %s",
        (aadhaar,),
    )
    return cursor.fetchone()


def _resolve_duration_days(license_type: str, duration_days: int | None) -> int | None:
    normalized = license_type.strip().lower()
    if normalized == "monthly":
        return 30
    if normalized == "yearly":
        return 365
    if normalized == "permanent":
        return None
    raise ServiceError(status_code=400, detail="Invalid license_type. Use monthly, yearly, or permanent.")


def _get_listing_row_by_id(cursor, listing_id: int):
    cursor.execute(
        """
        SELECT
            id,
            blockchain_id,
            owner_aadhaar,
            license_type,
            price_eth,
            price_inr,
            duration_days,
            is_active,
            created_at
        FROM creations
        WHERE id = %s
        """,
        (listing_id,),
    )
    return cursor.fetchone()


def _ensure_owner_and_active(listing_row, aadhaar: str, *, require_active: bool = False):
    if not listing_row:
        raise ServiceError(status_code=404, detail="Listing not found.")

    if listing_row["owner_aadhaar"] != aadhaar:
        raise ServiceError(status_code=401, detail="You are not allowed to modify this listing.")

    if require_active and not bool(listing_row["is_active"]):
        raise ServiceError(status_code=400, detail="Inactive listings cannot be edited.")


def _get_licenses_price_column(cursor) -> str:
    """Support both legacy (price_paid) and new (price_eth) licenses schemas."""
    cursor.execute("SHOW COLUMNS FROM licenses LIKE 'price_eth'")
    if cursor.fetchone():
        return "price_eth"

    cursor.execute("SHOW COLUMNS FROM licenses LIKE 'price_paid'")
    if cursor.fetchone():
        return "price_paid"

    raise ServiceError(status_code=500, detail="licenses table is missing price column.")


def signup_user(payload: SignupRequest) -> dict:
    if not payload.wallet_address.strip():
        raise ServiceError(status_code=400, detail="wallet_address is required.")

    try:
        with db_cursor() as (_, cursor):
            existing_user = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if existing_user:
                raise ServiceError(status_code=400, detail="A user with this Aadhaar already exists.")

            cursor.execute(
                """
                INSERT INTO users (name, email, aadhaar, wallet_address, password, blockchain_ids)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    payload.name.strip(),
                    payload.email.lower().strip(),
                    payload.aadhaar.strip(),
                    payload.wallet_address.strip(),
                    hash_password(payload.password),
                    json.dumps([]),
                ),
            )

            return {"message": "User signed up successfully."}
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error during signup.")


def login_user(payload: LoginRequest) -> UserResponse:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            user = UserRecord.from_db_row(row)
            if not verify_password(payload.password, user.password):
                raise ServiceError(status_code=401, detail="Invalid credentials.")

            return UserResponse(
                id=user.id,
                name=user.name,
                email=user.email,
                aadhaar=user.aadhaar,
                wallet_address=user.wallet_address,
                blockchain_ids=user.blockchain_ids,
            )
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error during login.")


def add_creation_id(payload: AddCreationRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            user = UserRecord.from_db_row(row)
            updated_ids = user.blockchain_ids + [str(payload.creationId)]

            cursor.execute(
                "UPDATE users SET blockchain_ids = %s WHERE aadhaar = %s",
                (json.dumps(updated_ids), payload.aadhaar),
            )

            return {
                "message": "Creation ID added successfully.",
                "blockchain_ids": updated_ids,
            }
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while adding creation ID.")


def get_creation_ids(payload: GetCreationIdsRequest) -> CreationIdsResponse:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            user = UserRecord.from_db_row(row)
            return CreationIdsResponse(aadhaar=user.aadhaar, creation_ids=user.blockchain_ids)
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while fetching creation IDs.")


def create_license_listing(payload: CreateLicenseListingRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            user = UserRecord.from_db_row(row)
            owns_creation = payload.blockchain_id in user.blockchain_ids
            if not owns_creation:
                raise ServiceError(
                    status_code=400,
                    detail="Ownership validation failed. blockchain_id does not belong to this Aadhaar.",
                )

            duration_days = _resolve_duration_days(payload.license_type, payload.duration_days)
            normalized_type = payload.license_type.strip().lower()
            converted_eth = _convert_inr_to_eth(payload.price_inr)

            cursor.execute(
                """
                INSERT INTO creations (
                    blockchain_id,
                    owner_aadhaar,
                    license_type,
                    price_eth,
                    price_inr,
                    duration_days,
                    is_active
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    payload.blockchain_id,
                    payload.aadhaar,
                    normalized_type,
                    converted_eth,
                    Decimal(str(payload.price_inr)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
                    duration_days,
                    True,
                ),
            )

            return {"message": "License listing created successfully."}
    except ServiceError:
        raise
    except Error as exc:
        if "Duplicate entry" in str(exc):
            raise ServiceError(status_code=400, detail="This creation is already listed for licensing.")
        raise ServiceError(status_code=500, detail="Database error while creating license listing.")


def my_issued_licenses(payload: MyIssuedLicensesRequest) -> LicenseListingsEnvelope:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            cursor.execute(
                """
                SELECT
                    id,
                    blockchain_id,
                    owner_aadhaar,
                    license_type,
                    price_eth,
                    price_inr,
                    duration_days,
                    is_active,
                    created_at
                FROM creations
                WHERE owner_aadhaar = %s
                ORDER BY created_at DESC
                """,
                (payload.aadhaar,),
            )
            rows = cursor.fetchall() or []

            listings = [
                LicenseListingResponse(
                    id=int(item["id"]),
                    blockchain_id=str(item["blockchain_id"]),
                    owner_aadhaar=item["owner_aadhaar"],
                    license_type=item["license_type"],
                    price_eth=float(item["price_eth"]),
                    price_inr=float(item["price_inr"]) if item["price_inr"] is not None else None,
                    duration_days=item["duration_days"],
                    is_active=bool(item["is_active"]),
                    created_at=item["created_at"].isoformat() if item["created_at"] else "",
                )
                for item in rows
            ]

            return LicenseListingsEnvelope(listings=listings)
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while fetching issued listings.")


def update_license_listing(payload: UpdateLicenseListingRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            listing_row = _get_listing_row_by_id(cursor, payload.listing_id)
            _ensure_owner_and_active(listing_row, payload.aadhaar, require_active=True)

            normalized_type = payload.license_type.strip().lower()
            duration_days = _resolve_duration_days(normalized_type, payload.duration_days)
            converted_eth = _convert_inr_to_eth(payload.price_inr)

            cursor.execute(
                """
                UPDATE creations
                SET
                    price_inr = %s,
                    price_eth = %s,
                    license_type = %s,
                    duration_days = %s
                WHERE id = %s
                """,
                (
                    Decimal(str(payload.price_inr)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
                    converted_eth,
                    normalized_type,
                    duration_days,
                    payload.listing_id,
                ),
            )

            return {"message": "Listing updated successfully."}
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while updating listing.")


def deactivate_listing(payload: DeactivateListingRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            listing_row = _get_listing_row_by_id(cursor, payload.listing_id)
            _ensure_owner_and_active(listing_row, payload.aadhaar, require_active=False)

            if not bool(listing_row["is_active"]):
                return {"message": "Listing is already inactive."}

            cursor.execute(
                "UPDATE creations SET is_active = FALSE WHERE id = %s",
                (payload.listing_id,),
            )

            return {"message": "Listing deactivated successfully."}
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while deactivating listing.")


def activate_listing(payload: ActivateListingRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            listing_row = _get_listing_row_by_id(cursor, payload.listing_id)
            _ensure_owner_and_active(listing_row, payload.aadhaar, require_active=False)

            if bool(listing_row["is_active"]):
                return {"message": "Listing is already active."}

            cursor.execute(
                "UPDATE creations SET is_active = TRUE WHERE id = %s",
                (payload.listing_id,),
            )

            return {"message": "Listing activated successfully."}
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while activating listing.")


def get_marketplace_listings(exclude_owner_aadhaar: str | None = None) -> list[MarketplaceListingResponse]:
    try:
        with db_cursor() as (_, cursor):
            if exclude_owner_aadhaar and exclude_owner_aadhaar.strip():
                cursor.execute(
                    """
                    SELECT
                        c.id,
                        c.blockchain_id,
                        c.owner_aadhaar,
                        u.wallet_address AS seller_wallet_address,
                        c.license_type,
                        c.price_inr,
                        c.price_eth,
                        c.duration_days
                    FROM creations c
                    INNER JOIN users u ON u.aadhaar = c.owner_aadhaar
                    WHERE c.is_active = TRUE AND c.owner_aadhaar != %s
                    ORDER BY c.created_at DESC
                    """,
                    (exclude_owner_aadhaar.strip(),),
                )
            else:
                cursor.execute(
                    """
                    SELECT
                        c.id,
                        c.blockchain_id,
                        c.owner_aadhaar,
                        u.wallet_address AS seller_wallet_address,
                        c.license_type,
                        c.price_inr,
                        c.price_eth,
                        c.duration_days
                    FROM creations c
                    INNER JOIN users u ON u.aadhaar = c.owner_aadhaar
                    WHERE c.is_active = TRUE
                    ORDER BY c.created_at DESC
                    """
                )
            rows = cursor.fetchall() or []

            return [
                MarketplaceListingResponse(
                    id=int(item["id"]),
                    blockchain_id=str(item["blockchain_id"]),
                    owner_aadhaar=item["owner_aadhaar"],
                    seller_wallet_address=item["seller_wallet_address"],
                    license_type=item["license_type"],
                    price_inr=float(item["price_inr"]) if item["price_inr"] is not None else None,
                    price_eth=float(item["price_eth"]),
                    duration_days=item["duration_days"],
                )
                for item in rows
            ]
    except Error:
        raise ServiceError(status_code=500, detail="Database error while fetching marketplace listings.")


def buy_license(payload: BuyLicenseRequest) -> dict:
    try:
        with db_cursor() as (_, cursor):
            buyer_row = _get_user_row_by_aadhaar(cursor, payload.buyer_aadhaar)
            if not buyer_row:
                raise ServiceError(status_code=404, detail="Buyer not found.")

            cursor.execute(
                """
                SELECT
                    id,
                    blockchain_id,
                    owner_aadhaar,
                    license_type,
                    price_eth,
                    duration_days,
                    is_active
                FROM creations
                WHERE id = %s
                """,
                (payload.creation_id,),
            )
            creation_row = cursor.fetchone()

            if not creation_row:
                raise ServiceError(status_code=404, detail="Requested listing does not exist.")

            if not bool(creation_row["is_active"]):
                raise ServiceError(status_code=400, detail="This listing is inactive and cannot be purchased.")

            if creation_row["owner_aadhaar"] == payload.buyer_aadhaar:
                raise ServiceError(status_code=400, detail="You cannot buy your own listing.")

            cursor.execute(
                """
                SELECT id
                FROM licenses
                WHERE buyer_aadhaar = %s
                  AND creation_id = %s
                  AND (end_date IS NULL OR end_date > NOW())
                LIMIT 1
                """,
                (payload.buyer_aadhaar, payload.creation_id),
            )
            duplicate = cursor.fetchone()
            if duplicate:
                raise ServiceError(status_code=400, detail="You already own an active license for this listing.")

            now = datetime.utcnow()
            duration_days = creation_row["duration_days"]
            end_date = None if duration_days is None else now + timedelta(days=int(duration_days))
            price_column = _get_licenses_price_column(cursor)

            cursor.execute(
                f"""
                INSERT INTO licenses (
                    creation_id,
                    buyer_aadhaar,
                    seller_aadhaar,
                    transaction_hash,
                    {price_column},
                    license_type,
                    start_date,
                    end_date
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    payload.creation_id,
                    payload.buyer_aadhaar,
                    creation_row["owner_aadhaar"],
                    payload.transaction_hash.strip(),
                    creation_row["price_eth"],
                    creation_row["license_type"],
                    now,
                    end_date,
                ),
            )

            return {"message": "License purchased successfully."}
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while storing license purchase.")


def my_purchased_licenses(payload: MyPurchasedLicensesRequest) -> PurchasedLicensesEnvelope:
    try:
        with db_cursor() as (_, cursor):
            row = _get_user_row_by_aadhaar(cursor, payload.aadhaar)
            if not row:
                raise ServiceError(status_code=404, detail="User not found.")

            price_column = _get_licenses_price_column(cursor)

            cursor.execute(
                f"""
                SELECT
                    l.id,
                    l.creation_id,
                    c.blockchain_id,
                    l.buyer_aadhaar,
                    l.seller_aadhaar,
                    l.transaction_hash,
                    l.{price_column} AS price_eth,
                    l.license_type,
                    l.start_date,
                    l.end_date
                FROM licenses l
                INNER JOIN creations c ON c.id = l.creation_id
                WHERE l.buyer_aadhaar = %s
                ORDER BY l.start_date DESC
                """,
                (payload.aadhaar,),
            )

            rows = cursor.fetchall() or []
            licenses = [
                PurchasedLicenseResponse(
                    id=int(item["id"]),
                    creation_id=int(item["creation_id"]),
                    blockchain_id=str(item["blockchain_id"]),
                    buyer_aadhaar=item["buyer_aadhaar"],
                    seller_aadhaar=item["seller_aadhaar"],
                    transaction_hash=item["transaction_hash"],
                    price_eth=float(item["price_eth"]),
                    license_type=item["license_type"],
                    start_date=item["start_date"].isoformat() if item["start_date"] else "",
                    end_date=item["end_date"].isoformat() if item["end_date"] else None,
                )
                for item in rows
            ]

            return PurchasedLicensesEnvelope(licenses=licenses)
    except ServiceError:
        raise
    except Error:
        raise ServiceError(status_code=500, detail="Database error while fetching purchased licenses.")
