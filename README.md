# Stellar Diploma Platform — Backend

> NestJS REST API for issuing, managing, and verifying tamper-proof academic credentials as **Soulbound NFTs** on the Stellar blockchain via Soroban smart contracts.

---

## Overview

Universities authenticate through this backend to issue non-transferable diploma NFTs to students. Metadata is pinned to IPFS, credential hashes are stored on-chain via Soroban, and anyone can verify a diploma publicly without an account.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 10 |
| Language | TypeScript 5.5 |
| Database | PostgreSQL (Prisma ORM) |
| Blockchain | Stellar / Soroban (`@stellar/stellar-sdk` 12) |
| Storage | IPFS via Pinata |
| Auth | JWT + Passport |
| Docs | Swagger (`@nestjs/swagger`) |
| Testing | Jest + Supertest |

---

## Project Structure

```
src/
├── modules/
│   ├── auth/           # University login, JWT strategy
│   ├── university/     # Registration, accreditation management
│   ├── diploma/        # Issuance, batch minting, revocation
│   └── verification/   # Public credential verification
├── blockchain/         # Soroban contract interaction service
├── metadata/           # IPFS upload & metadata construction
├── prisma/             # Prisma client service
├── app.module.ts
└── main.ts
prisma/
└── schema.prisma       # University, Diploma, VerificationLog models
```

---

## API Modules

### Auth — `/auth`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a university |
| POST | `/auth/login` | Login, returns JWT |

### University — `/university`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/university/me` | Get own university profile |
| PATCH | `/university/approve/:id` | Approve university (admin) |

### Diploma — `/diploma`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/diploma/issue` | Issue a single diploma NFT |
| POST | `/diploma/batch` | Batch issue via CSV upload |
| PATCH | `/diploma/revoke/:tokenId` | Revoke a diploma |
| GET | `/diploma` | List all diplomas for the university |

### Verification — `/verify`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/verify/:tokenId` | Publicly verify a diploma by token ID |

Swagger UI is available at `http://localhost:3000/api` when running.

---

## Database Schema

```
University   — id, name, email, walletAddress, accredited, status (PENDING/APPROVED/REMOVED)
Diploma      — id, tokenId, studentWallet, studentName, degree, major, metadataUri, revoked, universityId
VerificationLog — id, tokenId, employer, ipAddress, verifiedAt
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16
- A [Pinata](https://pinata.cloud) account for IPFS
- A Stellar testnet account with a deployed Soroban diploma contract

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

```env
PORT=3000
DATABASE_URL="postgresql://postgres:password@localhost:5432/stellar_diploma"
JWT_SECRET=your-secret
JWT_EXPIRES_IN=7d

STELLAR_NETWORK=testnet
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
DIPLOMA_CONTRACT_ID=your-diploma-contract-id
REGISTRY_CONTRACT_ID=your-registry-contract-id
ADMIN_SECRET_KEY=your-stellar-admin-secret-key

PINATA_API_KEY=your-pinata-api-key
PINATA_SECRET_KEY=your-pinata-secret-key
PINATA_GATEWAY=https://gateway.pinata.cloud
```

### 3. Run database migrations

```bash
npm run prisma:migrate
```

### 4. Start the server

```bash
# Development (watch mode)
npm run start:dev

# Production
npm run build
npm run start
```

---

## Docker

Runs the API + PostgreSQL together:

```bash
docker compose up --build
```

The API will be available at `http://localhost:3000`. Prisma migrations run automatically on startup.

---

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e
```

---

## Diploma Issuance Flow

```
University (authenticated)
  → POST /diploma/issue  { studentWallet, studentName, degree, major }
      → Metadata built & pinned to IPFS
      → Soroban contract called: mint_diploma(studentWallet, degree, metadataUri)
      → tokenId stored in PostgreSQL
      → Response: { tokenId, metadataUri, txHash }
```

## Verification Flow

```
Anyone
  → GET /verify/:tokenId
      → Soroban contract queried: verify_diploma(tokenId)
      → Checks: exists, not revoked, issuer accredited
      → VerificationLog recorded
      → Response: { valid, studentName, degree, institution, issuedAt }
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start:dev` | Start with hot reload |
| `npm run prisma:generate` | Regenerate Prisma client |
| `npm run prisma:migrate` | Run pending migrations |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm test` | Run unit tests |
