const { Auction, AUCTION_CATEGORIES } = require('../models/Auction');
const { isCloudinaryConfigured, uploadBufferToCloudinary } = require('../config/cloudinary');
const { closeSingleAuctionIfExpired } = require('../services/auctionCloser');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/auctions/categories
const getCategories = (req, res) => {
  res.status(200).json({ categories: AUCTION_CATEGORIES });
};

// POST /api/auctions
const createAuction = async (req, res, next) => {
  try {
    const { title, description, category, location, startingPrice, minimumIncrement, endTime } =
      req.body;

    const endDate = new Date(endTime);
    if (Number.isNaN(endDate.getTime()) || endDate.getTime() <= Date.now() + 60 * 1000) {
      return res.status(400).json({ message: 'End time must be at least 1 minute in the future' });
    }

    let uploadedImages = [];
    if (req.files && req.files.length > 0) {
      if (!isCloudinaryConfigured()) {
        return res.status(503).json({
          message:
            'Image upload is unavailable because Cloudinary credentials are missing in backend/.env',
        });
      }

      uploadedImages = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer))
      );
    }

    const parsedStartPrice = Number(startingPrice);
    const parsedMinIncrement = Number(minimumIncrement);

    const auction = await Auction.create({
      title,
      description,
      category,
      location: location?.trim() || 'India',
      images: uploadedImages,
      startingPrice: parsedStartPrice,
      currentPrice: parsedStartPrice,
      minimumIncrement: parsedMinIncrement,
      endTime: endDate,
      seller: req.user._id,
      status: 'pending',
    });

    await auction.populate('seller', 'name');

    return res.status(201).json({
      message: 'Listing created and awaiting admin approval',
      auction,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auctions
const getAuctions = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      status = 'active',
      sort = 'endingSoon',
      page = 1,
      limit = 9,
    } = req.query;

    const now = new Date();
    const filter = {};

    // Public browse only shows approved listings (never 'pending' or 'removed')
    if (status === 'ended') {
      filter.$or = [{ status: 'ended' }, { status: 'active', endTime: { $lte: now } }];
    } else if (status === 'all') {
      filter.status = { $in: ['active', 'ended'] };
    } else {
      filter.status = 'active';
      filter.endTime = { $gt: now };
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ title: regex }, { description: regex }] },
      ];
    }

    const sortOptions = {
      endingSoon: { endTime: 1 },
      newest: { createdAt: -1 },
      priceAsc: { currentPrice: 1 },
      priceDesc: { currentPrice: -1 },
    };
    const sortQuery = sortOptions[sort] || sortOptions.endingSoon;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(30, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (currentPage - 1) * pageLimit;

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate('seller', 'name')
        .sort(sortQuery)
        .skip(skip)
        .limit(pageLimit)
        .lean(),
      Auction.countDocuments(filter),
    ]);

    return res.status(200).json({
      auctions,
      pagination: {
        page: currentPage,
        limit: pageLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageLimit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auctions/:id
const getAuctionById = async (req, res, next) => {
  try {
    let auction = await Auction.findById(req.params.id)
      .populate('seller', 'name')
      .populate('highestBidder', 'name')
      .populate('winner', 'name');

    if (!auction || auction.status === 'removed') {
      return res.status(404).json({ message: 'Auction not found' });
    }

    const isOwner = req.user && auction.seller?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';

    if (auction.status === 'pending' && !isOwner && !isAdmin) {
      return res.status(404).json({ message: 'Auction not found' });
    }

    // Close immediately if endTime has already passed before the periodic closer ran
    auction = await closeSingleAuctionIfExpired(auction, req.app.get('io'));

    return res.status(200).json({ auction });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createAuction,
  getAuctions,
  getAuctionById,
};
