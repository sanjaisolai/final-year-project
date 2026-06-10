from fastapi import APIRouter, HTTPException, Query

from app.schemas.user_schema import (
    AddCreationRequest,
    AddCreationResponse,
    ActivateListingRequest,
    BuyLicenseRequest,
    CreationIdsResponse,
    CreateLicenseListingRequest,
    DeactivateListingRequest,
    GetCreationIdsRequest,
    LicenseListingsEnvelope,
    LoginRequest,
    MessageResponse,
    MarketplaceListingResponse,
    MyIssuedLicensesRequest,
    MyPurchasedLicensesRequest,
    PurchasedLicensesEnvelope,
    SignupRequest,
    UpdateLicenseListingRequest,
    UserResponse,
)
from app.services.user_service import (
    ServiceError,
    add_creation_id,
    activate_listing,
    buy_license,
    create_license_listing,
    deactivate_listing,
    get_creation_ids,
    my_purchased_licenses,
    login_user,
    my_issued_licenses,
    get_marketplace_listings,
    signup_user,
    update_license_listing,
)


router = APIRouter(tags=["Authentication"])


@router.post("/signup", response_model=MessageResponse, status_code=201)
def signup(payload: SignupRequest):
    try:
        return signup_user(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/login", response_model=UserResponse)
def login(payload: LoginRequest):
    try:
        return login_user(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/add-creation-id", response_model=AddCreationResponse)
def add_creation(payload: AddCreationRequest):
    try:
        return add_creation_id(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/get-creation-ids", response_model=CreationIdsResponse)
def get_creations(payload: GetCreationIdsRequest):
    try:
        return get_creation_ids(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/create-license-listing", response_model=MessageResponse)
def create_listing(payload: CreateLicenseListingRequest):
    try:
        return create_license_listing(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/my-issued-licenses", response_model=LicenseListingsEnvelope)
def my_issued(payload: MyIssuedLicensesRequest):
    try:
        return my_issued_licenses(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/update-license-listing", response_model=MessageResponse)
def update_listing(payload: UpdateLicenseListingRequest):
    try:
        return update_license_listing(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/deactivate-listing", response_model=MessageResponse)
def deactivate(payload: DeactivateListingRequest):
    try:
        return deactivate_listing(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/activate-listing", response_model=MessageResponse)
def activate(payload: ActivateListingRequest):
    try:
        return activate_listing(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.get("/marketplace-listings", response_model=list[MarketplaceListingResponse])
def marketplace_listings(exclude_aadhaar: str | None = Query(default=None)):
    try:
        return get_marketplace_listings(exclude_owner_aadhaar=exclude_aadhaar)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/buy-license", response_model=MessageResponse)
def buy_license_route(payload: BuyLicenseRequest):
    try:
        return buy_license(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/my-purchased-licenses", response_model=PurchasedLicensesEnvelope)
def my_purchased(payload: MyPurchasedLicensesRequest):
    try:
        return my_purchased_licenses(payload)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)
