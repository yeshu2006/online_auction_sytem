const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const { corsOriginHandler } = require('./config/cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust Render / reverse-proxy headers for accurate client IP rate limiting
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

app.use(
  cors({
    origin: corsOriginHandler,
    credentials: true,
  })
);

// General API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many requests, please slow down' },
});
app.use('/api', apiLimiter);

// Parse JSON request bodies
app.use(express.json({ limit: '100kb' }));

// Root & Health check endpoints (supports both /health and /api/health)
const healthCheck = async (req, res) => {
  let dbError = null;
  if (mongoose.connection.readyState !== 1 && process.env.NODE_ENV !== 'test') {
    try {
      await connectDB();
    } catch (err) {
      dbError = err.message;
    }
  }

  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'unavailable',
    ...(dbError ? { detail: dbError } : {}),
    timestamp: new Date().toISOString(),
  });
};

app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Auction System API is running' });
});
app.get('/health', healthCheck);
app.get('/api/health', healthCheck);

// Ensure MongoDB is connected on every API request (needed for serverless runtimes like Vercel)
app.use('/api', async (req, res, next) => {
  if (mongoose.connection.readyState === 1 || process.env.NODE_ENV === 'test') {
    return next();
  }
  try {
    await connectDB();
    return next();
  } catch (error) {
    return next(error);
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// 404 and centralized error handlers
app.use(notFound);
app.use(errorHandler);

module.exports = app;
