import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

import {
  buildCorsOptions,
  express5Sanitize,
  hppMiddleware,
  verifyCsrfOrigin,
} from './middleware/securityMiddleware.js';
import { globalLimiter } from './middleware/rateLimitMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { sendSuccess } from './utils/apiResponse.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

const app = express();

// Trust first reverse proxy in production / Render so rate limiting & secure cookies work accurately
if (
  process.env.NODE_ENV === 'production' ||
  process.env.TRUST_PROXY === 'true' ||
  process.env.RENDER === 'true'
) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS allowlist for customer & admin frontends (including OPTIONS preflight)
const corsOptions = buildCorsOptions();
app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));

// Request body parsers with strict payload size limits
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Signed/unsigned cookie parser
app.use(cookieParser());

// Express 5-safe NoSQL injection sanitization + HTTP Parameter Pollution protection
app.use(express5Sanitize);
app.use(hppMiddleware);
app.use('/api', verifyCsrfOrigin);

// Health check endpoints (before rate limiter so load-balancer probes are never throttled)
const healthHandler = (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const readyState = mongoose.connection.readyState;
  const dbStatus = dbStates[readyState] || 'unknown';
  const isDbConnected = readyState === 1;
  const payload = {
    status: isDbConnected || process.env.NODE_ENV === 'test' ? 'ok' : 'degraded',
    environment: process.env.NODE_ENV || 'development',
    database: dbStatus,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  if (!isDbConnected && process.env.NODE_ENV !== 'test') {
    return res.status(503).json({
      success: false,
      message: 'Service unavailable: database is not connected',
      data: payload,
    });
  }

  return sendSuccess(res, {
    message: 'API is healthy',
    data: payload,
  });
};

app.get('/health', healthHandler);
app.get('/api/v1/health', healthHandler);

// Global rate limit on API routes
app.use('/api', globalLimiter);

// API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/uploads', uploadRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
