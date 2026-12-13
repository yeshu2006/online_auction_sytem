import { io } from 'socket.io-client';

function resolveSocketUrl() {
  const raw = (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL)?.trim();
  if (!raw) {
    return 'http://localhost:5000';
  }
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, '').replace(/\/api$/, '');
}

const SOCKET_URL = resolveSocketUrl();

/**
 * Creates an authenticated Socket.IO client for real-time auction updates.
 */
export const createAuctionSocket = (token) => {
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });
};
