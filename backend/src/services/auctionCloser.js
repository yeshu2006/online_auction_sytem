const { Auction } = require('../models/Auction');

let closerTimer = null;

/**
 * Closes a single auction atomically if its endTime has passed and records the highest bidder as winner.
 */
const closeSingleAuctionIfExpired = async (auction, io = null) => {
  if (!auction || auction.status !== 'active') return auction;
  if (new Date(auction.endTime).getTime() > Date.now()) return auction;

  const closed = await Auction.findOneAndUpdate(
    { _id: auction._id, status: 'active', endTime: { $lte: new Date() } },
    {
      $set: {
        status: 'ended',
        winner: auction.highestBidder || null,
      },
    },
    { new: true }
  )
    .populate('seller', 'name')
    .populate('highestBidder', 'name')
    .populate('winner', 'name');

  if (!closed) {
    return Auction.findById(auction._id)
      .populate('seller', 'name')
      .populate('highestBidder', 'name')
      .populate('winner', 'name');
  }

  if (io) {
    io.to(`auction:${closed._id}`).emit('auction:closed', {
      auctionId: closed._id.toString(),
      status: closed.status,
      winner: closed.winner,
      currentPrice: closed.currentPrice,
    });
  }

  return closed;
};

/**
 * Finds all active auctions whose endTime has passed and closes them on the server.
 */
const closeExpiredAuctions = async (io = null) => {
  const now = new Date();
  const expired = await Auction.find({
    status: 'active',
    endTime: { $lte: now },
  }).select('_id highestBidder status endTime');

  for (const item of expired) {
    await closeSingleAuctionIfExpired(item, io);
  }

  return expired.length;
};

/**
 * Starts the periodic background job that closes expired auctions every 10 seconds.
 */
const startAuctionCloser = (io = null, intervalMs = 10000) => {
  stopAuctionCloser();
  closeExpiredAuctions(io).catch((err) => {
    console.error('Initial auction closer error:', err.message);
  });

  closerTimer = setInterval(() => {
    closeExpiredAuctions(io).catch((err) => {
      console.error('Auction closer tick error:', err.message);
    });
  }, intervalMs);
};

const stopAuctionCloser = () => {
  if (closerTimer) {
    clearInterval(closerTimer);
    closerTimer = null;
  }
};

module.exports = {
  closeSingleAuctionIfExpired,
  closeExpiredAuctions,
  startAuctionCloser,
  stopAuctionCloser,
};
