# Project Flow and Technology Overview

This document explains the full flow of the project (signup -> login -> creation minting -> licensing -> purchase) and the technologies used, based on the current codebase.

## 1) Tech Stack (What is used and where)

### Frontend
- React + Vite for the UI and dev server. See [frontend/package.json](frontend/package.json).
- React Router for routing. See [frontend/src/App.jsx](frontend/src/App.jsx).
- Tailwind CSS for styling. See [frontend/tailwind.config.js](frontend/tailwind.config.js).
- Ethers.js for blockchain interaction with MetaMask. See [frontend/src/web3/contract.js](frontend/src/web3/contract.js).
- IPFS HTTP client for file uploads to a local IPFS node. See [frontend/src/web3/ipfs.js](frontend/src/web3/ipfs.js).
- Lucide React for icons. See [frontend/package.json](frontend/package.json).

### Backend
- FastAPI for REST APIs. See [backend/app/main.py](backend/app/main.py).
- MySQL for data storage. See [backend/app/database.py](backend/app/database.py).
- mysql-connector-python for DB access. See [backend/requirements.txt](backend/requirements.txt).
- bcrypt for password hashing. See [backend/app/utils/security.py](backend/app/utils/security.py).
- Pydantic for input validation. See [backend/app/schemas/user_schema.py](backend/app/schemas/user_schema.py).

### Blockchain
- Solidity smart contract (CreationRegistry). See [smartcontract/ip.sol](smartcontract/ip.sol).
- Sepolia testnet (chainId 11155111) and MetaMask. See [frontend/src/web3/config.js](frontend/src/web3/config.js).
- Deployed contract address: 0x447af12AfdC412C14B038B71fcBF7bfd70c2d722. See [frontend/src/web3/config.js](frontend/src/web3/config.js).

### IPFS
- Local IPFS node at http://127.0.0.1:5001 for upload (IPFS Desktop). See [frontend/src/web3/ipfs.js](frontend/src/web3/ipfs.js).
- Viewing uses gateway links like http://localhost:8080/ipfs/<CID> in the UI. See [frontend/src/pages/Marketplace.jsx](frontend/src/pages/Marketplace.jsx) and [frontend/src/pages/MyLicenses.jsx](frontend/src/pages/MyLicenses.jsx).

## 2) Data Storage Model (What is stored and where)

### MySQL (Off-chain)
- Users table
  - Fields: name, email, aadhaar, wallet_address, password (bcrypt), blockchain_ids (JSON array).
  - Created in [backend/app/database.py](backend/app/database.py).
- Creations table (license listings)
  - Fields: blockchain_id, owner_aadhaar, license_type, price_eth, price_inr, duration_days, is_active.
  - Created in [backend/app/database.py](backend/app/database.py) and [backend/app/sql/phase1_licensing.sql](backend/app/sql/phase1_licensing.sql).
- Licenses table (purchased licenses)
  - Fields: creation_id, buyer_aadhaar, seller_aadhaar, transaction_hash, price_eth, license_type, start_date, end_date.
  - Created in [backend/app/database.py](backend/app/database.py) and [backend/app/sql/phase1_licensing.sql](backend/app/sql/phase1_licensing.sql).

### Blockchain (On-chain)
- Each creation is stored in the smart contract as:
  - userName, aadhaarNumber, creationName, creationDetails, ipfsHash, timestamp.
  - See [smartcontract/ip.sol](smartcontract/ip.sol).

### IPFS (Off-chain content)
- The actual file content is uploaded to IPFS; only the CID is stored on-chain.
- Upload logic is in [frontend/src/web3/ipfs.js](frontend/src/web3/ipfs.js).

### Browser Local Storage (Client session)
- Logged-in user session is stored in localStorage under key `ip_registry_session`.
- See [frontend/src/context/AuthContext.jsx](frontend/src/context/AuthContext.jsx).

## 3) End-to-End Flows

### A) Signup Flow (User registers)
1. User fills: name, email, Aadhaar number (12 digits), password, wallet address.
   - UI: [frontend/src/pages/Signup.jsx](frontend/src/pages/Signup.jsx).
2. Wallet address is fetched via MetaMask (eth_requestAccounts).
   - UI logic: [frontend/src/pages/Signup.jsx](frontend/src/pages/Signup.jsx).
3. Frontend sends POST /signup to backend.
   - API client: [frontend/src/services/api.js](frontend/src/services/api.js).
4. Backend validates input with Pydantic schema (SignupRequest).
   - Schema: [backend/app/schemas/user_schema.py](backend/app/schemas/user_schema.py).
5. Backend checks if Aadhaar exists; hashes password using bcrypt; stores user in MySQL.
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).
   - Hashing: [backend/app/utils/security.py](backend/app/utils/security.py).

Stored details on signup:
- name, email, aadhaar, wallet_address, password (bcrypt hash), blockchain_ids (empty list)
- Storage code: [backend/app/services/user_service.py](backend/app/services/user_service.py).

### B) Login Flow
1. User enters Aadhaar + password.
   - UI: [frontend/src/pages/Login.jsx](frontend/src/pages/Login.jsx).
2. Frontend calls POST /login.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
3. Backend verifies Aadhaar exists, checks bcrypt password.
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).
4. Backend returns user profile (including wallet address and blockchain_ids).
5. Frontend saves session in localStorage (`ip_registry_session`).
   - Auth state: [frontend/src/context/AuthContext.jsx](frontend/src/context/AuthContext.jsx).

### C) Register Creation (Mint on-chain + store ID)
1. User fills creation details and selects a file.
   - UI: [frontend/src/pages/AddCreation.jsx](frontend/src/pages/AddCreation.jsx).
2. File is uploaded to IPFS (local node), returns CID.
   - Logic: [frontend/src/web3/ipfs.js](frontend/src/web3/ipfs.js).
3. App ensures MetaMask is on Sepolia and sends `addCreation` transaction.
   - Contract helpers: [frontend/src/web3/contract.js](frontend/src/web3/contract.js).
   - ABI and address: [frontend/src/web3/config.js](frontend/src/web3/config.js).
4. Tx receipt is parsed for `CreationAdded` event to extract `creationId`.
   - Logic: [frontend/src/pages/AddCreation.jsx](frontend/src/pages/AddCreation.jsx).
5. Frontend calls POST /add-creation-id to store creationId in MySQL against Aadhaar.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
   - Backend: [backend/app/services/user_service.py](backend/app/services/user_service.py).

On-chain stored fields:
- userName, aadhaarNumber, creationName, creationDetails, ipfsHash, timestamp.
- Contract: [smartcontract/ip.sol](smartcontract/ip.sol).

Off-chain stored fields:
- creationId appended to users.blockchain_ids in MySQL.
- Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).

### D) View My Creations (Fetch on-chain metadata)
1. Frontend calls POST /get-creation-ids to get all creation IDs for Aadhaar.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
2. For each ID, frontend calls `getCreation` on the smart contract to fetch metadata.
   - UI: [frontend/src/pages/MyCreations.jsx](frontend/src/pages/MyCreations.jsx).

### E) Create License Listing (List a creation for sale)
1. User chooses a creation and fills license type + price in INR.
   - UI: [frontend/src/pages/MyLicenses.jsx](frontend/src/pages/MyLicenses.jsx).
2. Frontend calls POST /create-license-listing.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
3. Backend verifies the creation belongs to the Aadhaar (ownership check).
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).
4. Backend converts INR to ETH using CoinGecko price API and stores listing.
   - Conversion: [backend/app/services/user_service.py](backend/app/services/user_service.py).
5. Listing stored in MySQL `creations` table (is_active = true).

Algorithm detail:
- license_type is normalized to monthly/yearly/permanent; duration_days is 30/365/null.
- INR -> ETH conversion uses live CoinGecko ETH/INR rate and rounds to 9 decimals.
- Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).

### F) Marketplace (Browse listings + hydrate metadata)
1. Frontend calls GET /marketplace-listings (excludes current user Aadhaar).
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
2. Backend returns active listings with seller wallet address.
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).
3. Frontend hydrates each listing with on-chain metadata via `getCreation`.
   - UI: [frontend/src/pages/Marketplace.jsx](frontend/src/pages/Marketplace.jsx).

### G) Buy License (On-chain payment + off-chain record)
1. User clicks Buy License in Marketplace.
2. Frontend ensures Sepolia network and sends ETH from buyer to seller wallet.
   - MetaMask + ethers: [frontend/src/pages/Marketplace.jsx](frontend/src/pages/Marketplace.jsx).
3. After tx confirms, frontend calls POST /buy-license with tx hash.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
4. Backend validates:
   - Listing exists and active.
   - Buyer is not the seller.
   - Buyer does not already have active license.
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).
5. Backend writes license record into MySQL licenses table with end_date:
   - end_date = now + duration_days or null if permanent.

### H) View Purchased Licenses
1. Frontend calls POST /my-purchased-licenses.
2. Backend returns purchased licenses (joined with blockchain_id).
3. Frontend hydrates with on-chain metadata and shows IPFS links.
   - UI: [frontend/src/pages/MyLicenses.jsx](frontend/src/pages/MyLicenses.jsx).

### I) Manage Issued Listings (Edit/Deactivate/Activate)
1. Frontend calls:
   - POST /my-issued-licenses to list.
   - POST /update-license-listing to edit price/type.
   - POST /deactivate-listing or /activate-listing.
   - API: [frontend/src/services/api.js](frontend/src/services/api.js).
2. Backend validates ownership and updates DB.
   - Logic: [backend/app/services/user_service.py](backend/app/services/user_service.py).

## 4) Auth and Security Details
- Passwords are stored as bcrypt hashes, never in plain text.
  - See [backend/app/utils/security.py](backend/app/utils/security.py).
- Aadhaar is used as the primary identity key across tables.
  - Validation is enforced in Pydantic schemas.
  - See [backend/app/schemas/user_schema.py](backend/app/schemas/user_schema.py).
- No JWT or token-based auth is implemented; session is stored in browser localStorage.
  - See [frontend/src/context/AuthContext.jsx](frontend/src/context/AuthContext.jsx).

## 5) Algorithms and Conversions Used
- Password hashing: bcrypt with salt.
  - See [backend/app/utils/security.py](backend/app/utils/security.py).
- INR -> ETH conversion: live CoinGecko price API and decimal rounding to 9 decimals.
  - See [backend/app/services/user_service.py](backend/app/services/user_service.py).
- License duration mapping:
  - monthly = 30 days, yearly = 365 days, permanent = null.
  - See [backend/app/services/user_service.py](backend/app/services/user_service.py).
- Blockchain creation ID extraction:
  - Parse `CreationAdded` event logs from tx receipt; fallback to contract count - 1.
  - See [frontend/src/pages/AddCreation.jsx](frontend/src/pages/AddCreation.jsx).

## 6) API Endpoints Summary
- POST /signup
- POST /login
- POST /add-creation-id
- POST /get-creation-ids
- POST /create-license-listing
- POST /my-issued-licenses
- POST /update-license-listing
- POST /deactivate-listing
- POST /activate-listing
- GET /marketplace-listings
- POST /buy-license
- POST /my-purchased-licenses

Endpoint handlers are in [backend/app/routes/auth_routes.py](backend/app/routes/auth_routes.py), implemented in [backend/app/services/user_service.py](backend/app/services/user_service.py).


