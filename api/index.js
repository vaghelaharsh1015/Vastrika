import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, lastDbError } from '../backend/config/db.js';

// Routes
import authRoutes from '../backend/routes/authRoutes.js';
import productRoutes from '../backend/routes/productRoutes.js';
import orderRoutes from '../backend/routes/orderRoutes.js';
import contactRoutes from '../backend/routes/contactRoutes.js';
import adminRoutes from '../backend/routes/adminRoutes.js';

// Middlewares
import { errorHandler } from '../backend/middleware/errorMiddleware.js';

dotenv.config();

const app = express();

// Middleware to ensure DB is connected for serverless calls
app.use(async (req, res, next) => {
  if (req.path === '/api/health') {
    return next();
  }
  if (mongoose.connection.readyState !== 1) {
    await connectDB();
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: lastDbError
        ? `Database connection failed: ${lastDbError}`
        : 'Database is not connected. Please allow 0.0.0.0/0 in MongoDB Atlas Network Access.',
    });
  }
  next();
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    await connectDB();
  }
  res.json({
    success: true,
    message: 'Vastrika Serverless API is online',
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    dbError: lastDbError || null,
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// Error Handler
app.use(errorHandler);

export default app;
