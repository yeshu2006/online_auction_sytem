const express = require('express');
const { body } = require('express-validator');
const {
  getCategories,
  createAuction,
  getAuctions,
  getAuctionById,
} = require('../controllers/auctionController');
const { AUCTION_CATEGORIES } = require('../models/Auction');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const { uploadImages } = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validateMiddleware');
const bidRoutes = require('./bidRoutes');

const router = express.Router();

const createAuctionRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be between 3 and 120 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(AUCTION_CATEGORIES)
    .withMessage('Choose a valid category'),
  body('startingPrice')
    .isFloat({ min: 1 })
    .withMessage('Starting price must be at least 1'),
  body('minimumIncrement')
    .isFloat({ min: 1 })
    .withMessage('Minimum increment must be at least 1'),
  body('endTime')
    .notEmpty()
    .withMessage('End time is required')
    .isISO8601()
    .withMessage('Enter a valid end date and time'),
];

router.get('/categories', getCategories);
router.get('/', getAuctions);
router.use('/:id/bids', bidRoutes);
router.get('/:id', optionalProtect, getAuctionById);
router.post('/', protect, uploadImages, createAuctionRules, validate, createAuction);

module.exports = router;
