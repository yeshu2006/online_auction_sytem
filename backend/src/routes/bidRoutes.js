const express = require('express');
const { body } = require('express-validator');
const { getAuctionBids, placeBid } = require('../controllers/bidController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router({ mergeParams: true });

const bidRules = [
  body('amount')
    .notEmpty()
    .withMessage('Bid amount is required')
    .isFloat({ gt: 0 })
    .withMessage('Bid amount must be greater than 0'),
];

router.get('/', optionalProtect, getAuctionBids);
router.post('/', protect, bidRules, validate, placeBid);

module.exports = router;
