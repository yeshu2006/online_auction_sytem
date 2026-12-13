const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { Auction } = require('../models/Auction');
const Bid = require('../models/Bid');

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

const LEGACY_USD_TITLES = [
  '1968 Omega Seamaster Chronograph',
  'Minimalist Abstract Oil on Linen',
  'Leica M3 Rangefinder Camera Body',
  '18k Gold Signet Ring with Onyx',
  'First Edition Architectural Monograph',
  'Italian Calfskin Weekender Bag',
  '1972 Triumph Bonneville Restoration',
  'Brass Desk Balance & Weights Set',
  'Pending Review: Ceramic Espresso Set',
  'Completed Lot: Braun Desk Clock',
];

const seedDatabase = async () => {
  await connectDB();

  const ensureUser = async ({ name, email, password, role }) => {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, password, role });
    }
    return user;
  };

  const admin = await ensureUser({
    name: 'Aarav Mehta',
    email: 'admin@aurelia.test',
    password: 'Password123!',
    role: 'admin',
  });

  const seller = await ensureUser({
    name: 'Priya Sharma',
    email: 'seller@aurelia.test',
    password: 'Password123!',
    role: 'user',
  });

  const bidder = await ensureUser({
    name: 'Rohan Kulkarni',
    email: 'bidder@aurelia.test',
    password: 'Password123!',
    role: 'user',
  });

  // Remove old USD sample listings if present
  const oldAuctions = await Auction.find({ title: { $in: LEGACY_USD_TITLES } }).select('_id');
  if (oldAuctions.length > 0) {
    const oldIds = oldAuctions.map((a) => a._id);
    await Bid.deleteMany({ auction: { $in: oldIds } });
    await Auction.deleteMany({ _id: { $in: oldIds } });
  }

  const sampleAuctions = [
    {
      title: '1978 HMT Pilot Mechanical Hand-Wound Watch',
      description:
        'Original Bengaluru-made HMT Pilot 17-jewel hand-wound mechanical wristwatch with matte black dial, luminous numerals, and serviced movement.',
      category: 'Watches',
      location: 'Bengaluru',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 12000,
      currentPrice: 12000,
      minimumIncrement: 500,
      endTime: hoursFromNow(0.75),
      seller: seller._id,
      status: 'active',
    },
    {
      title: 'Contemporary Mixed Media on Canvas (36 x 48 in)',
      description:
        'Original studio-framed Indian modernist composition in earthy ochre and indigo tones. Includes signed certificate of authenticity.',
      category: 'Art',
      location: 'Mumbai',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 45000,
      currentPrice: 45000,
      minimumIncrement: 2500,
      endTime: hoursFromNow(18),
      seller: seller._id,
      status: 'active',
    },
    {
      title: '22k Gold & Kundan Heritage Signet Ring',
      description:
        'Handcrafted Jaipur 22k yellow gold ring set with uncut polki stone and meenakari enamel detailing on the inner band. BIS hallmarked.',
      category: 'Jewelry',
      location: 'Jaipur',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 38000,
      currentPrice: 38000,
      minimumIncrement: 1500,
      endTime: hoursFromNow(36),
      seller: seller._id,
      status: 'active',
    },
    {
      title: '19th-Century Malabar Brass Nilavilakku Lamp',
      description:
        'Traditional five-wick heavy cast-brass standing oil lamp from Kerala with natural aged patina and detachable finial.',
      category: 'Antiques',
      location: 'Kochi',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 18500,
      currentPrice: 18500,
      minimumIncrement: 1000,
      endTime: hoursFromNow(28),
      seller: admin._id,
      status: 'active',
    },
    {
      title: 'Leica M3 Rangefinder 35mm Film Camera',
      description:
        'Collector-grade classic mechanical rangefinder camera body with crystal-clear brightline viewfinder and smooth shutter speeds.',
      category: 'Electronics',
      location: 'New Delhi',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 145000,
      currentPrice: 145000,
      minimumIncrement: 5000,
      endTime: hoursFromNow(48),
      seller: seller._id,
      status: 'active',
    },
    {
      title: 'First Edition Indian Architecture Monograph (1974)',
      description:
        'Clothbound hardcover architectural monograph featuring rare archival plates of Chandigarh and Ahmedabad modernist landmarks.',
      category: 'Collectibles',
      location: 'Ahmedabad',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 8500,
      currentPrice: 8500,
      minimumIncrement: 500,
      endTime: hoursFromNow(72),
      seller: seller._id,
      status: 'active',
    },
    {
      title: 'Handcrafted Vegetable-Tanned Leather Weekender',
      description:
        'Full-grain buffalo leather duffle made in Kanpur with solid antique brass buckles and cotton canvas lining.',
      category: 'Fashion',
      location: 'Kanpur',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 11000,
      currentPrice: 11000,
      minimumIncrement: 500,
      endTime: hoursFromNow(60),
      seller: seller._id,
      status: 'active',
    },
    {
      title: '1986 Royal Enfield Bullet 350 Cast-Iron',
      description:
        'Restored right-side gearshift Madras-era cast-iron 350cc thumper with original heavy crank and valid RC papers.',
      category: 'Vehicles',
      location: 'Chennai',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 185000,
      currentPrice: 185000,
      minimumIncrement: 5000,
      endTime: hoursFromNow(96),
      seller: seller._id,
      status: 'active',
    },
    {
      title: 'Pending Review: Bidriware Silver Inlay Vase',
      description:
        'Handcrafted Bidar zinc-copper alloy vase featuring traditional pure silver tarkashi floral inlay, awaiting admin approval.',
      category: 'Antiques',
      location: 'Hyderabad',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 9500,
      currentPrice: 9500,
      minimumIncrement: 500,
      endTime: hoursFromNow(48),
      seller: seller._id,
      status: 'pending',
    },
    {
      title: 'Completed Lot: Jaipuri Blue Pottery Desk Set',
      description:
        'Glazed quartz-stone blue pottery decorative platter and pen stand crafted in Jaipur.',
      category: 'Collectibles',
      location: 'Jaipur',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?auto=format&fit=crop&w=1000&q=80',
        },
      ],
      startingPrice: 4500,
      currentPrice: 6000,
      minimumIncrement: 500,
      endTime: hoursFromNow(-2),
      seller: seller._id,
      highestBidder: bidder._id,
      winner: bidder._id,
      bidCount: 2,
      status: 'ended',
    },
  ];

  let inserted = 0;
  for (const item of sampleAuctions) {
    const exists = await Auction.findOne({ title: item.title });
    if (!exists) {
      const created = await Auction.create(item);
      inserted += 1;

      if (created.title === '1978 HMT Pilot Mechanical Hand-Wound Watch') {
        await Bid.create([
          {
            auction: created._id,
            bidder: admin._id,
            amount: 12500,
            createdAt: new Date(Date.now() - 25 * 60 * 1000),
          },
          {
            auction: created._id,
            bidder: bidder._id,
            amount: 13000,
            createdAt: new Date(Date.now() - 10 * 60 * 1000),
          },
        ]);
        await Auction.updateOne(
          { _id: created._id },
          { $set: { currentPrice: 13000, highestBidder: bidder._id, bidCount: 2 } }
        );
      }

      if (created.title === 'Completed Lot: Jaipuri Blue Pottery Desk Set') {
        await Bid.create([
          {
            auction: created._id,
            bidder: admin._id,
            amount: 5500,
            createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
          },
          {
            auction: created._id,
            bidder: bidder._id,
            amount: 6000,
            createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
          },
        ]);
      }
    }
  }

  console.log(`Seed complete: ${inserted} new Indian auction(s) added.`);
  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
