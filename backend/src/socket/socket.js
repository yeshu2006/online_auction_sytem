const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { corsOriginHandler } = require('../config/cors');

let ioInstance = null;

/**
 * Initializes Socket.IO with JWT authentication and per-auction rooms.
 */
const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOriginHandler,
      credentials: true,
    },
  });

  // Authenticate every socket connection with the user's JWT
  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user || user.isBlocked) {
        return next(new Error('Authentication failed'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('auction:join', (auctionId) => {
      if (mongoose.Types.ObjectId.isValid(auctionId)) {
        socket.join(`auction:${auctionId}`);
      }
    });

    socket.on('auction:leave', (auctionId) => {
      if (mongoose.Types.ObjectId.isValid(auctionId)) {
        socket.leave(`auction:${auctionId}`);
      }
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => ioInstance;

module.exports = { initSocket, getIO };
