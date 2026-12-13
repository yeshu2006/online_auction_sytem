const express = require('express');
const {
  getWatchlist,
  toggleWatchlist,
  getMyListings,
  getMyBids,
  getWonAuctions,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/watchlist', getWatchlist);
router.post('/watchlist/:auctionId', toggleWatchlist);
router.get('/my-listings', getMyListings);
router.get('/my-bids', getMyBids);
router.get('/won-auctions', getWonAuctions);

module.exports = router;
