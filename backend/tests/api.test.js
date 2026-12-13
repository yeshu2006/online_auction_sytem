const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
process.env.NODE_ENV = 'test';
process.env.MONGO_DB_NAME = 'online_auction_system_test';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const { Auction } = require('../src/models/Auction');
const Bid = require('../src/models/Bid');
const { closeExpiredAuctions } = require('../src/services/auctionCloser');

describe('Auth, Listings, Bidding, Dashboard & Admin API Tests', () => {
  const runId = Date.now();
  const createdUserIds = [];
  const createdAuctionIds = [];

  let sellerToken;
  let bidderToken;
  let bidderId;
  let adminToken;
  let auctionId;

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    if (createdAuctionIds.length > 0) {
      await Bid.deleteMany({ auction: { $in: createdAuctionIds } });
      await Auction.deleteMany({ _id: { $in: createdAuctionIds } });
    }
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await mongoose.disconnect();
  });

  describe('Auth API', () => {
    const sellerEmail = `seller_${runId}@test.com`;
    const bidderEmail = `bidder_${runId}@test.com`;
    const adminEmail = `admin_${runId}@test.com`;

    test('registers seller and bidder, rejects duplicate email', async () => {
      const sellerRes = await request(app).post('/api/auth/register').send({
        name: 'Test Seller',
        email: sellerEmail,
        password: 'password123',
      });
      expect(sellerRes.status).toBe(201);
      expect(sellerRes.body.token).toBeDefined();
      expect(sellerRes.body.user.role).toBe('user');
      sellerToken = sellerRes.body.token;
      createdUserIds.push(sellerRes.body.user.id);

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Duplicate',
        email: sellerEmail,
        password: 'password123',
      });
      expect(dupRes.status).toBe(409);

      const bidderRes = await request(app).post('/api/auth/register').send({
        name: 'Test Bidder',
        email: bidderEmail,
        password: 'password123',
      });
      expect(bidderRes.status).toBe(201);
      bidderToken = bidderRes.body.token;
      bidderId = bidderRes.body.user.id;
      createdUserIds.push(bidderId);

      // Create admin directly in DB for moderation tests
      const adminUser = await User.create({
        name: 'Test Admin',
        email: adminEmail,
        password: 'password123',
        role: 'admin',
      });
      createdUserIds.push(adminUser._id);

      const adminLogin = await request(app).post('/api/auth/login').send({
        email: adminEmail,
        password: 'password123',
      });
      expect(adminLogin.status).toBe(200);
      adminToken = adminLogin.body.token;
    });

    test('rejects bad password and protects /api/auth/me', async () => {
      const badLogin = await request(app).post('/api/auth/login').send({
        email: sellerEmail,
        password: 'wrongpassword',
      });
      expect(badLogin.status).toBe(401);

      const noAuth = await request(app).get('/api/auth/me');
      expect(noAuth.status).toBe(401);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe(sellerEmail);
    });
  });

  describe('Listings & Admin Approval API', () => {
    test('seller creates pending listing, admin approves it, public browse finds it', async () => {
      const createRes = await request(app)
        .post('/api/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: `Vintage Watch ${runId}`,
          description: 'Classic mechanical timepiece in working condition.',
          category: 'Watches',
          startingPrice: 500,
          minimumIncrement: 50,
          endTime: new Date(Date.now() + 3600 * 1000).toISOString(),
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.auction.status).toBe('pending');
      auctionId = createRes.body.auction._id;
      createdAuctionIds.push(auctionId);

      // Pending listing should not appear in public browse
      const hiddenBrowse = await request(app).get('/api/auctions').query({ search: `${runId}` });
      expect(hiddenBrowse.status).toBe(200);
      expect(hiddenBrowse.body.auctions).toHaveLength(0);

      // Regular user cannot approve
      const nonAdminApprove = await request(app)
        .patch(`/api/admin/listings/${auctionId}/approve`)
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(nonAdminApprove.status).toBe(403);

      // Admin approves listing
      const approveRes = await request(app)
        .patch(`/api/admin/listings/${auctionId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(approveRes.status).toBe(200);
      expect(approveRes.body.auction.status).toBe('active');

      // Now public browse finds it
      const visibleBrowse = await request(app)
        .get('/api/auctions')
        .query({ search: `${runId}`, category: 'Watches', sort: 'priceAsc' });
      expect(visibleBrowse.status).toBe(200);
      expect(visibleBrowse.body.auctions).toHaveLength(1);
    });
  });

  describe('Bidding, Watchlist, Dashboard & Auto-Close API', () => {
    test('enforces bidding rules and records valid bid', async () => {
      const selfBid = await request(app)
        .post(`/api/auctions/${auctionId}/bids`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ amount: 600 });
      expect(selfBid.status).toBe(403);

      const lowBid = await request(app)
        .post(`/api/auctions/${auctionId}/bids`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ amount: 520 });
      expect(lowBid.status).toBe(400);

      const validBid = await request(app)
        .post(`/api/auctions/${auctionId}/bids`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ amount: 550 });
      expect(validBid.status).toBe(201);
      expect(validBid.body.auction.currentPrice).toBe(550);
      expect(validBid.body.auction.bidCount).toBe(1);

      const historyRes = await request(app).get(`/api/auctions/${auctionId}/bids`);
      expect(historyRes.status).toBe(200);
      expect(historyRes.body.bids).toHaveLength(1);
    });

    test('extends auction endTime by 2 minutes when bid is placed in final 2 minutes (soft close)', async () => {
      const soonAuction = await Auction.create({
        title: `Soft Close Lot ${runId}`,
        description: 'Tests automatic 2-minute anti-sniping timer extension.',
        category: 'Antiques',
        location: 'Mumbai',
        startingPrice: 1000,
        currentPrice: 1000,
        minimumIncrement: 100,
        endTime: new Date(Date.now() + 45 * 1000),
        seller: createdUserIds[0],
        status: 'active',
      });
      createdAuctionIds.push(soonAuction._id);

      const beforeEnd = soonAuction.endTime.getTime();
      const bidRes = await request(app)
        .post(`/api/auctions/${soonAuction._id}/bids`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ amount: 1100 });

      expect(bidRes.status).toBe(201);
      expect(bidRes.body.extended).toBe(true);
      expect(new Date(bidRes.body.auction.endTime).getTime()).toBeGreaterThan(beforeEnd + 40 * 1000);
    });

    test('updates watchlist, my-listings, my-bids, closes auction, and shows won auction', async () => {
      const watchRes = await request(app)
        .post(`/api/users/watchlist/${auctionId}`)
        .set('Authorization', `Bearer ${bidderToken}`);
      expect(watchRes.status).toBe(200);
      expect(watchRes.body.inWatchlist).toBe(true);

      const myListingsRes = await request(app)
        .get('/api/users/my-listings')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(myListingsRes.status).toBe(200);
      expect(myListingsRes.body.auctions.some((a) => a._id === auctionId)).toBe(true);

      const myBidsRes = await request(app)
        .get('/api/users/my-bids')
        .set('Authorization', `Bearer ${bidderToken}`);
      expect(myBidsRes.status).toBe(200);
      const originalBidEntry = myBidsRes.body.bids.find((b) => b.auction._id === auctionId);
      expect(originalBidEntry.myHighestBid).toBe(550);

      // Expire the auction and run server-side closer
      await Auction.updateOne({ _id: auctionId }, { $set: { endTime: new Date(Date.now() - 1000) } });
      await closeExpiredAuctions(null);

      const wonRes = await request(app)
        .get('/api/users/won-auctions')
        .set('Authorization', `Bearer ${bidderToken}`);
      expect(wonRes.status).toBe(200);
      expect(wonRes.body.auctions.some((a) => a._id === auctionId)).toBe(true);
    });

    test('admin can block user and remove listing', async () => {
      const blockRes = await request(app)
        .patch(`/api/admin/users/${bidderId}/block`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isBlocked: true });
      expect(blockRes.status).toBe(200);
      expect(blockRes.body.user.isBlocked).toBe(true);

      const blockedMe = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${bidderToken}`);
      expect(blockedMe.status).toBe(403);

      const removeRes = await request(app)
        .patch(`/api/admin/listings/${auctionId}/remove`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(removeRes.status).toBe(200);
      expect(removeRes.body.auction.status).toBe('removed');
    });
  });
});
