const User = require('../models/User');
const { Auction } = require('../models/Auction');
const Bid = require('../models/Bid');

// GET /api/users/watchlist
const getWatchlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'watchlist',
      match: { status: { $ne: 'removed' } },
      populate: { path: 'seller', select: 'name' },
    });

    return res.status(200).json({ auctions: user?.watchlist || [] });
  } catch (error) {
    next(error);
  }
};

// POST /api/users/watchlist/:auctionId
const toggleWatchlist = async (req, res, next) => {
  try {
    const { auctionId } = req.params;
    const auction = await Auction.findById(auctionId).select('status');
    if (!auction || auction.status === 'removed') {
      return res.status(404).json({ message: 'Auction not found' });
    }

    const user = await User.findById(req.user._id);
    const exists = user.watchlist.some((id) => id.toString() === auctionId);

    if (exists) {
      user.watchlist = user.watchlist.filter((id) => id.toString() !== auctionId);
    } else {
      user.watchlist.push(auctionId);
    }

    await user.save();

    return res.status(200).json({
      inWatchlist: !exists,
      watchlist: user.watchlist.map((id) => id.toString()),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/my-listings
const getMyListings = async (req, res, next) => {
  try {
    const auctions = await Auction.find({ seller: req.user._id })
      .populate('winner', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ auctions });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/my-bids
const getMyBids = async (req, res, next) => {
  try {
    const userBids = await Bid.find({ bidder: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'auction',
        populate: [
          { path: 'seller', select: 'name' },
          { path: 'highestBidder', select: 'name' },
          { path: 'winner', select: 'name' },
        ],
      })
      .lean();

    // Group bids by auction, keeping the user's highest bid and latest timestamp per auction
    const byAuction = new Map();
    for (const bid of userBids) {
      if (!bid.auction || bid.auction.status === 'removed') continue;
      const key = bid.auction._id.toString();
      const existing = byAuction.get(key);

      if (!existing) {
        byAuction.set(key, {
          auction: bid.auction,
          myHighestBid: bid.amount,
          lastBidAt: bid.createdAt,
        });
      } else if (bid.amount > existing.myHighestBid) {
        existing.myHighestBid = bid.amount;
      }
    }

    return res.status(200).json({ bids: Array.from(byAuction.values()) });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/won-auctions
const getWonAuctions = async (req, res, next) => {
  try {
    const auctions = await Auction.find({
      status: 'ended',
      winner: req.user._id,
    })
      .populate('seller', 'name')
      .sort({ endTime: -1 })
      .lean();

    return res.status(200).json({ auctions });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWatchlist,
  toggleWatchlist,
  getMyListings,
  getMyBids,
  getWonAuctions,
};
