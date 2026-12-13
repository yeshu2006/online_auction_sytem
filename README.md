# Auction System

A full-stack Online Auction System built with React (Vite), Node.js, Express, Socket.IO, MongoDB Atlas, Cloudinary, and Recharts. Designed with clean MVC architecture on the backend and a minimal Light/Dark theme UI on the frontend.

## Tech Stack

- **Frontend:** React (Vite), React Router, Axios, Socket.IO Client, Recharts, Plain CSS (Light & Dark themes)
- **Backend:** Node.js, Express, Socket.IO, Mongoose (MVC structure)
- **Database:** MongoDB Atlas (with replica-set transactions for concurrent bids)
- **Image Uploads:** Multer (memory storage) + Cloudinary
- **Security:** JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Express Validator
- **Testing:** Jest, Supertest

---

## Folder Structure

```text
online_auction_sytem/
├── backend/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   ├── src/
│   │   ├── app.js                  # Express app, security middleware, routes
│   │   ├── server.js               # HTTP server, Socket.IO, auto-closer job
│   │   ├── config/
│   │   │   ├── db.js               # MongoDB Atlas connection
│   │   │   └── cloudinary.js       # Cloudinary buffer upload & delete
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── auctionController.js
│   │   │   ├── bidController.js    # Transactional bid placement
│   │   │   ├── userController.js   # Watchlist, My Listings, My Bids, Won Auctions
│   │   │   └── adminController.js  # Approve/remove listings, block/unblock users
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── uploadMiddleware.js
│   │   │   ├── validateMiddleware.js
│   │   │   └── errorMiddleware.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Auction.js
│   │   │   └── Bid.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── auctionRoutes.js
│   │   │   ├── bidRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   └── adminRoutes.js
│   │   ├── seed/seed.js            # Sample users, auctions, bids
│   │   ├── services/auctionCloser.js
│   │   ├── socket/socket.js
│   │   └── utils/bidRules.js       # Pure bid rule validation
│   └── tests/
│       ├── bidRules.test.js        # Unit tests for bid rules
│       ├── api.test.js             # Auth, listings, bidding, dashboard, admin tests
│       └── concurrentBids.test.js  # Simultaneous bidding transaction tests
├── frontend/
│   ├── .env.example
│   ├── vercel.json                 # SPA rewrite rules for Vercel
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/                    # Axios instance & Socket.IO client
│       ├── components/             # Navbar, AuctionCard, Countdown, PriceChart, StateBox
│       ├── constants/              # Categories & currency formatter
│       ├── context/                # AuthContext & ThemeContext (Light/Dark)
│       └── pages/                  # Browse, Detail, Create Listing, Dashboard, Admin, Auth
├── render.yaml
└── README.md
```

---

## Local Setup

### 1. Backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/
MONGO_DB_NAME=online_auction_system
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Seed sample data and start the server:

```bash
npm run seed
npm run dev
```

Seeded accounts:
- **Admin:** `admin@aurelia.test` / `Password123!`
- **Seller:** `seller@aurelia.test` / `Password123!`
- **Bidder:** `bidder@aurelia.test` / `Password123!`

### 2. Frontend

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Running Automated Tests

From `backend/`:

```bash
npm test
```

Test suites included:
1. `tests/bidRules.test.js` — Unit tests for server-side bidding rules (self-bid, end time, minimum increment, auction status).
2. `tests/api.test.js` — Supertest integration tests for Auth, Listings, Admin moderation, Bidding, Watchlist, Dashboard, and automatic closing.
3. `tests/concurrentBids.test.js` — Concurrent test sending simultaneous bids from two users to verify MongoDB transaction consistency.

*(API and concurrency tests run against the `online_auction_system_test` database on your MongoDB Atlas cluster and clean up after running.)*

---

## API Reference

### Health & Auth
- `GET /api/health` — Server health check
- `POST /api/auth/register` — Register a user (`role` is always `'user'`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `POST /api/auth/logout` — Protected logout endpoint
- `GET /api/auth/me` — Get currently signed-in user

### Auctions & Bidding
- `GET /api/auctions/categories` — List valid auction categories
- `GET /api/auctions` — Browse approved auctions (`search`, `category`, `status`, `sort`, `page`, `limit`)
- `GET /api/auctions/:id` — Get single auction details (auto-closes if expired)
- `POST /api/auctions` — Create listing (`multipart/form-data`, up to 4 images in field `images`)
- `GET /api/auctions/:id/bids` — Get bid history for an auction
- `POST /api/auctions/:id/bids` — Place bid inside a MongoDB transaction

### User Dashboard (Protected)
- `GET /api/users/watchlist` — User's saved auctions
- `POST /api/users/watchlist/:auctionId` — Toggle auction in watchlist
- `GET /api/users/my-listings` — Auctions created by the user
- `GET /api/users/my-bids` — Auctions the user has bid on with highest bid status
- `GET /api/users/won-auctions` — Closed auctions won by the user

### Admin (Protected + `admin` role)
- `GET /api/admin/listings?status=pending|active|ended|removed|all` — View listings for moderation
- `PATCH /api/admin/listings/:id/approve` — Approve a pending listing
- `PATCH /api/admin/listings/:id/remove` — Remove a listing (and delete Cloudinary images)
- `GET /api/admin/users` — List all users
- `PATCH /api/admin/users/:id/block` — Block or unblock a user

### Socket.IO Events
- Connection requires JWT via `auth: { token }`.
- Client emits: `auction:join` (`auctionId`), `auction:leave` (`auctionId`).
- Server emits to room `auction:<id>`: `bid:new`, `auction:closed`.

---

## Deployment Guide (Render + Vercel)

### 1. Deploy Backend on Render
1. Push your repository to GitHub.
2. In Render, create a new **Web Service** (or use `render.yaml` via Blueprint).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `MONGO_DB_NAME=online_auction_system`
   - `JWT_SECRET=<strong random secret>`
   - `CLIENT_URL=https://your-vercel-app.vercel.app`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
5. Deploy and note your Render URL (e.g., `https://auction-system-backend.onrender.com`).

### 2. Deploy Frontend on Vercel
1. In Vercel, import the same GitHub repository.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables in Vercel:
   - `VITE_API_URL=https://auction-system-backend.onrender.com/api`
   - `VITE_SOCKET_URL=https://auction-system-backend.onrender.com`
4. Deploy. `frontend/vercel.json` handles React Router refreshes automatically.
5. Update `CLIENT_URL` on Render to match your exact Vercel URL (`https://...vercel.app`) and redeploy if needed.
