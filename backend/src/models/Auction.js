const mongoose = require('mongoose');

const AUCTION_CATEGORIES = [
  'Art',
  'Watches',
  'Jewelry',
  'Antiques',
  'Collectibles',
  'Electronics',
  'Fashion',
  'Vehicles',
  'Other',
];

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const auctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: AUCTION_CATEGORIES,
    },
    location: {
      type: String,
      trim: true,
      maxlength: [60, 'Location cannot exceed 60 characters'],
      default: 'India',
    },
    images: {
      type: [imageSchema],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: 'A listing can have at most 4 images',
      },
      default: [],
    },
    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required'],
      min: [1, 'Starting price must be at least 1'],
    },
    currentPrice: {
      type: Number,
      required: true,
      min: [1, 'Current price must be at least 1'],
    },
    minimumIncrement: {
      type: Number,
      required: [true, 'Minimum increment is required'],
      min: [1, 'Minimum increment must be at least 1'],
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    highestBidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    bidCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'ended', 'removed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

auctionSchema.index({ status: 1, endTime: 1 });
auctionSchema.index({ category: 1, status: 1 });
auctionSchema.index({ seller: 1 });

module.exports = {
  Auction: mongoose.model('Auction', auctionSchema),
  AUCTION_CATEGORIES,
};
