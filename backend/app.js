import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import mongoose from 'mongoose';
import { connectDB, lastDbError } from './config/db.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import couponRoutes from './routes/couponRoutes.js';

// Middleware imports
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

export const createApp = () => {
  const app = express();

  // Trust proxy for accurate rate-limiting behind Vercel / reverse proxies
  app.set('trust proxy', 1);

  // Security headers
  app.use(helmet());

  // Body parsers with payload size limit
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Sanitize against NoSQL operator injection ($gt, $ne, etc.)
  app.use(mongoSanitize());

  // Strict CORS configuration
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    ...envOrigins,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null,
  ].filter(Boolean);

  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      const host = req.header('Host');
      const isSameOrigin = origin && host && (origin === `https://${host}` || origin === `http://${host}`);

      if (
        !origin ||
        isSameOrigin ||
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('Not allowed by CORS'));
    })
  );

  // Lightweight request logging in development
  if (process.env.NODE_ENV === 'development') {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
      });
      next();
    });
  }

  // General API rate limiter
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests from this IP. Please try again later.',
    },
  });

  // Strict auth rate limiter (brute-force protection)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  });

  // Contact form rate limiter
  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many inquiries submitted. Please try again later.',
    },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);

  // Health Check API
  app.get('/api/health', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    const isConnected = mongoose.connection.readyState === 1;
    res.status(isConnected ? 200 : 503).json({
      success: isConnected,
      message: isConnected
        ? 'Vastrika Luxury E-Commerce API is running gracefully'
        : 'Database is currently unavailable',
      database: isConnected ? 'Connected' : 'Disconnected',
      ...(process.env.NODE_ENV !== 'production' && lastDbError ? { dbError: lastDbError } : {}),
      timestamp: new Date().toISOString(),
    });
  });

  // Ensure MongoDB is connected before handling API routes
  app.use('/api', async (req, res, next) => {
    if (req.path === '/health') {
      return next();
    }
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message:
          process.env.NODE_ENV !== 'production' && lastDbError
            ? `Database connection failed: ${lastDbError}`
            : 'Service temporarily unavailable. Please try again shortly.',
      });
    }
    next();
  });

  // Mount Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/contact', (req, res, next) => {
    if (req.method === 'POST') {
      return contactLimiter(req, res, next);
    }
    return next();
  }, contactRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/coupons', couponRoutes);

  // Root route
  app.get('/', (req, res) => {
    res.send('👑 Vastrika Luxury Ethnic Wear Backend API is online.');
  });

  // Error handling middleware
  app.use(notFound);
  app.use(errorHandler);

  return app;
};
