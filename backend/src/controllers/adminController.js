const User = require('../models/User');
const { Auction } = require('../models/Auction');
const { deleteFromCloudinary } = require('../config/cloudinary');

// GET /api/admin/listings
const getAdminListings = async (req, res, next) => {
  try {
    const { status = 'all' } = req.query;
    const filter = status && status !== 'all' ? { status } : {};

    const auctions = await Auction.find(filter)
      .populate('seller', 'name email')
      .populate('winner', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ auctions });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/listings/:id/approve
const approveListing = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction || auction.status === 'removed') {
      return res.status(404).json({ message: 'Auction not found' });
    }

    if (auction.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending listings can be approved' });
    }

    if (new Date(auction.endTime).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Cannot approve a listing whose end time has passed' });
    }

    auction.status = 'active';
    await auction.save();
    await auction.populate('seller', 'name email');

    return res.status(200).json({
      message: 'Listing approved',
      auction,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/listings/:id/remove
const removeListing = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) {
      return res.status(404).json({ message: 'Auction not found' });
    }

    if (auction.status === 'removed') {
      return res.status(400).json({ message: 'Listing is already removed' });
    }

    auction.status = 'removed';
    await auction.save();

    if (auction.images?.length) {
      await Promise.all(auction.images.map((img) => deleteFromCloudinary(img.publicId)));
    }

    return res.status(200).json({
      message: 'Listing removed',
      auction,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users
const getAdminUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/block
const toggleBlockUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot block your own account' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBlocked =
      typeof req.body?.isBlocked === 'boolean' ? req.body.isBlocked : !user.isBlocked;
    await user.save();

    return res.status(200).json({
      message: user.isBlocked ? 'User blocked' : 'User unblocked',
      user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminListings,
  approveListing,
  removeListing,
  getAdminUsers,
  toggleBlockUser,
};
