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

describe('Concurrent Bidding Transaction Tests', () => {
  const runId = Date.now();
  const createdUserIds = [];
  const createdAuctionIds = [];

  let sellerId;
  let userOneToken;
  let userTwoToken;

  beforeAll(async () => {
    await connectDB();

    const seller = await User.create({
      name: 'Concurrent Seller',
      email: `conc_seller_${runId}@test.com`,
      password: 'password123',
    });
    sellerId = seller._id;
    createdUserIds.push(seller._id);

    const u1 = await request(app).post('/api/auth/register').send({
      name: 'Bidder Alpha',
      email: `conc_b1_${runId}@test.com`,
      password: 'password123',
    });
    userOneToken = u1.body.token;
    createdUserIds.push(u1.body.user.id);

    const u2 = await request(app).post('/api/auth/register').send({
      name: 'Bidder Beta',
      email: `conc_b2_${runId}@test.com`,
      password: 'password123',
    });
    userTwoToken = u2.body.token;
    createdUserIds.push(u2.body.user.id);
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

  test('two users bidding the exact same amount at the same time: only one succeeds', async () => {
    const auction = await Auction.create({
      title: `Concurrent Test Auction ${runId}`,
      description: 'Verifies MongoDB transaction consistency under simultaneous bids.',
      category: 'Collectibles',
      startingPrice: 500,
      currentPrice: 500,
      minimumIncrement: 50,
      endTime: new Date(Date.now() + 60 * 60 * 1000),
      seller: sellerId,
      status: 'active',
    });
    createdAuctionIds.push(auction._id);

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/auctions/${auction._id}/bids`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ amount: 550 }),
      request(app)
        .post(`/api/auctions/${auction._id}/bids`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ amount: 550 }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses[0]).toBe(201);
    expect([400, 409]).toContain(statuses[1]);

    const updated = await Auction.findById(auction._id);
    const bids = await Bid.find({ auction: auction._id });

    expect(updated.currentPrice).toBe(550);
    expect(updated.bidCount).toBe(1);
    expect(bids).toHaveLength(1);
    expect(updated.highestBidder.toString()).toBe(bids[0].bidder.toString());
  });

  test('two users bidding different amounts concurrently leave auction state consistent with bids', async () => {
    const auction = await Auction.create({
      title: `Concurrent Multi-Amount ${runId}`,
      description: 'Verifies highest bid and bidCount stay consistent after concurrent requests.',
      category: 'Art',
      startingPrice: 500,
      currentPrice: 500,
      minimumIncrement: 50,
      endTime: new Date(Date.now() + 60 * 60 * 1000),
      seller: sellerId,
      status: 'active',
    });
    createdAuctionIds.push(auction._id);

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/auctions/${auction._id}/bids`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ amount: 600 }),
      request(app)
        .post(`/api/auctions/${auction._id}/bids`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ amount: 750 }),
    ]);

    expect([res1.status, res2.status]).toContain(201);

    const updated = await Auction.findById(auction._id);
    const bids = await Bid.find({ auction: auction._id }).sort({ amount: -1 });

    expect(bids.length).toBeGreaterThanOrEqual(1);
    expect(updated.bidCount).toBe(bids.length);
    expect(updated.currentPrice).toBe(bids[0].amount);
    expect(updated.highestBidder.toString()).toBe(bids[0].bidder.toString());
  });
});
