const { validateBidRules } = require('../src/utils/bidRules');

describe('Bid Rules Unit Tests', () => {
  const futureDate = new Date(Date.now() + 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 60 * 1000);

  const baseAuction = {
    _id: 'auction-1',
    seller: 'seller-1',
    currentPrice: 500,
    minimumIncrement: 50,
    endTime: futureDate,
    status: 'active',
  };

  test('rejects missing or removed auction', () => {
    expect(validateBidRules({ auction: null, bidderId: 'user-2', amount: 600 })).toEqual({
      valid: false,
      statusCode: 404,
      message: 'Auction not found',
    });

    expect(
      validateBidRules({
        auction: { ...baseAuction, status: 'removed' },
        bidderId: 'user-2',
        amount: 600,
      })
    ).toEqual({
      valid: false,
      statusCode: 404,
      message: 'Auction not found',
    });
  });

  test('rejects pending auction awaiting approval', () => {
    const result = validateBidRules({
      auction: { ...baseAuction, status: 'pending' },
      bidderId: 'user-2',
      amount: 600,
    });
    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(400);
  });

  test('rejects bid on your own listing', () => {
    const result = validateBidRules({
      auction: baseAuction,
      bidderId: 'seller-1',
      amount: 600,
    });
    expect(result).toEqual({
      valid: false,
      statusCode: 403,
      message: 'You cannot bid on your own listing',
    });
  });

  test('rejects bid after end time or on ended auction', () => {
    const expired = validateBidRules({
      auction: { ...baseAuction, endTime: pastDate },
      bidderId: 'user-2',
      amount: 600,
    });
    expect(expired.valid).toBe(false);
    expect(expired.statusCode).toBe(400);

    const ended = validateBidRules({
      auction: { ...baseAuction, status: 'ended' },
      bidderId: 'user-2',
      amount: 600,
    });
    expect(ended.valid).toBe(false);
    expect(ended.statusCode).toBe(400);
  });

  test('rejects invalid or below-minimum-increment amounts', () => {
    expect(
      validateBidRules({ auction: baseAuction, bidderId: 'user-2', amount: -10 }).valid
    ).toBe(false);

    expect(
      validateBidRules({ auction: baseAuction, bidderId: 'user-2', amount: 'abc' }).valid
    ).toBe(false);

    const tooLow = validateBidRules({
      auction: baseAuction,
      bidderId: 'user-2',
      amount: 549,
    });
    expect(tooLow).toEqual({
      valid: false,
      statusCode: 400,
      message: 'Bid must be at least ₹550',
    });
  });

  test('accepts bid equal to or higher than currentPrice + minimumIncrement', () => {
    const exact = validateBidRules({
      auction: baseAuction,
      bidderId: 'user-2',
      amount: 550,
    });
    expect(exact).toEqual({ valid: true, amount: 550, minimumAllowed: 550 });

    const higher = validateBidRules({
      auction: baseAuction,
      bidderId: 'user-2',
      amount: 700,
    });
    expect(higher).toEqual({ valid: true, amount: 700, minimumAllowed: 550 });
  });
});
