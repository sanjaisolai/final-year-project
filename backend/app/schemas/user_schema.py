from typing import List

from pydantic import BaseModel, Field


class SignupRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)
    aadhaar: str = Field(..., pattern=r"^\d{12}$")
    password: str = Field(..., min_length=6, max_length=128)
    wallet_address: str = Field(..., min_length=1, max_length=255)


class LoginRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")
    password: str = Field(..., min_length=1)


class AddCreationRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")
    creationId: str = Field(..., min_length=1, max_length=255)


class GetCreationIdsRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    aadhaar: str
    wallet_address: str
    blockchain_ids: List[str] = []


class MessageResponse(BaseModel):
    message: str


class AddCreationResponse(BaseModel):
    message: str
    blockchain_ids: List[str]


class CreationIdsResponse(BaseModel):
    aadhaar: str
    creation_ids: List[str]


class CreateLicenseListingRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")
    blockchain_id: str = Field(..., min_length=1, max_length=255)
    license_type: str = Field(..., min_length=1, max_length=20)
    price_inr: float = Field(..., gt=0)
    duration_days: int | None = Field(default=None, ge=1)


class MyIssuedLicensesRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")


class UpdateLicenseListingRequest(BaseModel):
    listing_id: int = Field(..., ge=1)
    aadhaar: str = Field(..., pattern=r"^\d{12}$")
    price_inr: float = Field(..., gt=0)
    license_type: str = Field(..., min_length=1, max_length=20)
    duration_days: int | None = Field(default=None, ge=1)


class DeactivateListingRequest(BaseModel):
    listing_id: int = Field(..., ge=1)
    aadhaar: str = Field(..., pattern=r"^\d{12}$")


class ActivateListingRequest(BaseModel):
    listing_id: int = Field(..., ge=1)
    aadhaar: str = Field(..., pattern=r"^\d{12}$")


class LicenseListingResponse(BaseModel):
    id: int
    blockchain_id: str
    owner_aadhaar: str
    license_type: str
    price_eth: float
    price_inr: float | None
    duration_days: int | None
    is_active: bool
    created_at: str


class LicenseListingsEnvelope(BaseModel):
    listings: List[LicenseListingResponse]


class MarketplaceListingResponse(BaseModel):
    id: int
    blockchain_id: str
    owner_aadhaar: str
    seller_wallet_address: str
    license_type: str
    price_inr: float | None
    price_eth: float
    duration_days: int | None


class BuyLicenseRequest(BaseModel):
    buyer_aadhaar: str = Field(..., pattern=r"^\d{12}$")
    creation_id: int = Field(..., ge=1)
    transaction_hash: str = Field(..., min_length=1, max_length=255)


class MyPurchasedLicensesRequest(BaseModel):
    aadhaar: str = Field(..., pattern=r"^\d{12}$")


class PurchasedLicenseResponse(BaseModel):
    id: int
    creation_id: int
    blockchain_id: str
    buyer_aadhaar: str
    seller_aadhaar: str
    transaction_hash: str
    price_eth: float
    license_type: str
    start_date: str
    end_date: str | None


class PurchasedLicensesEnvelope(BaseModel):
    licenses: List[PurchasedLicenseResponse]
