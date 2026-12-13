/**
 * Pure server-side bid rule validation.
 * Extracted into its own module so both the controller and Jest unit tests can call it directly.
 */
function validateBidRules({ auction, bidderId, amount, now = new Date() }) {
  if (!auction || auction.status === 'removed') {
    return { valid: false, statusCode: 404, message: 'Auction not found' };
  }

  if (auction.status === 'pending') {
    return { valid: false, statusCode: 400, message: 'Auction is awaiting approval' };
  }

  if (auction.status === 'ended' || new Date(auction.endTime).getTime() <= now.getTime()) {
    return { valid: false, statusCode: 400, message: 'Auction has already ended' };
  }

  const sellerId = auction.seller?._id ? auction.seller._id.toString() : auction.seller.toString();
  if (sellerId === bidderId.toString()) {
    return { valid: false, statusCode: 403, message: 'You cannot bid on your own listing' };
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { valid: false, statusCode: 400, message: 'Enter a valid bid amount' };
  }

  const minimumAllowed = Number(auction.currentPrice) + Number(auction.minimumIncrement);
  if (numericAmount < minimumAllowed) {
    return {
      valid: false,
      statusCode: 400,
      message: `Bid must be at least ₹${minimumAllowed.toLocaleString('en-IN')}`,
    };
  }

  return { valid: true, amount: numericAmount, minimumAllowed };
}

module.exports = { validateBidRules };
