const mongoose = require('mongoose');
const { Auction } = require('../models/Auction');
const Bid = require('../models/Bid');
const { validateBidRules } = require('../utils/bidRules');

// GET /api/auctions/:id/bids
const getAuctionBids = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id).select('status seller');
    if (!auction || auction.status === 'removed') {
      return res.status(404).json({ message: 'Auction not found' });
    }

    const isOwner = req.user && auction.seller.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    if (auction.status === 'pending' && !isOwner && !isAdmin) {
      return res.status(404).json({ message: 'Auction not found' });
    }

    const bids = await Bid.find({ auction: req.params.id })
      .populate('bidder', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ bids });
  } catch (error) {
    next(error);
  }
};

// POST /api/auctions/:id/bids
const placeBid = async (req, res, next) => {
  const session = await mongoose.startSession();
  const auctionId = req.params.id;
  const { amount } = req.body;

  try {
    let result = null;

    await session.withTransaction(async () => {
      const now = new Date();
      const auction = await Auction.findById(auctionId).session(session);

      const validation = validateBidRules({
        auction,
        bidderId: req.user._id,
        amount,
        now,
      });

      if (!validation.valid) {
        const err = new Error(validation.message);
        err.statusCode = validation.statusCode;
        throw err;
      }

      const SOFT_CLOSE_WINDOW_MS = 2 * 60 * 1000;
      const remainingMs = new Date(auction.endTime).getTime() - now.getTime();
      const shouldExtend = remainingMs > 0 && remainingMs <= SOFT_CLOSE_WINDOW_MS;
      const nextEndTime = shouldExtend
        ? new Date(now.getTime() + SOFT_CLOSE_WINDOW_MS)
        : auction.endTime;

      const updatedAuction = await Auction.findOneAndUpdate(
        {
          _id: auctionId,
          status: 'active',
          endTime: { $gt: now },
          currentPrice: auction.currentPrice,
        },
        {
          $set: {
            currentPrice: validation.amount,
            highestBidder: req.user._id,
            endTime: nextEndTime,
          },
          $inc: { bidCount: 1 },
        },
        { new: true, session }
      ).populate('highestBidder', 'name');

      if (!updatedAuction) {
        const err = new Error('Another bid was placed just before yours, please try again');
        err.statusCode = 409;
        throw err;
      }

      const [createdBid] = await Bid.create(
        [
          {
            auction: auction._id,
            bidder: req.user._id,
            amount: validation.amount,
          },
        ],
        { session }
      );

      result = {
        extended: shouldExtend,
        auction: updatedAuction,
        bid: {
          _id: createdBid._id,
          auction: createdBid.auction,
          amount: createdBid.amount,
          createdAt: createdBid.createdAt,
          bidder: {
            _id: req.user._id,
            name: req.user.name,
          },
        },
      };
    });

    // Broadcast live update to everyone in this auction's Socket.IO room
    const io = req.app.get('io');
    if (io && result) {
      io.to(`auction:${auctionId}`).emit('bid:new', {
        auctionId,
        currentPrice: result.auction.currentPrice,
        bidCount: result.auction.bidCount,
        highestBidder: result.auction.highestBidder,
        endTime: result.auction.endTime,
        extended: result.extended,
        bid: result.bid,
      });
    }

    return res.status(201).json({
      message: result.extended ? 'Bid placed — timer extended by 2 minutes' : 'Bid placed',
      extended: result.extended,
      bid: result.bid,
      auction: result.auction,
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

module.exports = {
  getAuctionBids,
  placeBid,
};
