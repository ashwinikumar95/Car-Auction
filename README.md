# Car Auction API

REST API for car auctions: MongoDB + Express + JWT auth.

## Setup

```env
MONGODB_URI=mongodb://127.0.0.1:27017/car-auction
JWT_SECRET=your-long-random-secret
PORT=3000
```

```bash
npm install && npm run dev   # or npm start
```

## Auth

Header: `Authorization: Bearer <token>`

| How | Endpoint | Body |
|-----|----------|------|
| Register | `POST /api/v1/register` | `name`, `email`, `password` (≥8 chars) |
| Login | `POST /api/v1/login` | `email`, `password` → returns `token` |
| Admin token | `POST /api/v1/auction/token` | `username: "Admin"`, `password: "Admin"` (no Bearer) |
| Logout | `POST /api/v1/logout` | Bearer required; revokes `jti`. Second logout with same token → 401 |

## Happy path

1. Get a token (login or `/auction/token`).
2. `POST /api/v1/car` — `make`, `model`, `year` (+ optional fields). Response **`carId`** is a UUID — keep it.
3. `POST /api/v1/auction/createAuction` — `carId` (that UUID), `startingPrice`, `startTime`, `endTime` (ISO; end must be after start). Status **CREATED**.
4. `PATCH /api/v1/auction/startAuction/:auctionId` — **`auctionId` = auction Mongo `_id`**, not the UUID `auctionId` field. Needs `now ≥ startTime` and `now < endTime`. Status → **STARTED**.
5. `POST /api/v1/auction/placeBids` — `auctionId` (Mongo `_id`), `bidAmount`. Auction **STARTED**, `startTime ≤ now < endTime`, bid must beat current high (or starting price).
6. `GET /api/v1/auction/:auctionId/winner-bid` — same Mongo `_id` in the path.

**End of bidding:** no cron. When `now ≥ endTime`, the next handler that runs the check flips **STARTED** → **ENDED**; bids are already rejected at `endTime`.

## IDs (don’t mix these up)

- **Car** in `createAuction`: use UUID **`carId`** from the car response.
- **Auction** in URL / `placeBids` body: use Mongo **`_id`**.

## All routes

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/v1/register` | No |
| POST | `/api/v1/login` | No |
| POST | `/api/v1/logout` | Yes |
| POST | `/api/v1/car` | Yes |
| POST | `/api/v1/auction/token` | No |
| POST | `/api/v1/auction/createAuction` | Yes |
| PATCH | `/api/v1/auction/startAuction/:auctionId` | Yes |
| POST | `/api/v1/auction/placeBids` | Yes |
| GET | `/api/v1/auction/:auctionId/winner-bid` | Yes |

## Postman

`postman/Car-Auction-API.postman_collection.json` — set `baseUrl`; run Token/Login → Create Car → Create Auction (vars chain automatically).

## Code map

`app.js` · `config/` · `src/routes` · `src/controllers` · `src/models` · `src/middleware/authMiddleware.js`
