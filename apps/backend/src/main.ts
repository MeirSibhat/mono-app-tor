import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './db/connect';
import authRoutes        from './routes/auth';
import businessRoutes    from './routes/businesses';
import appointmentRoutes from './routes/appointments';
import workerRoutes      from './routes/worker';
import { authMiddleware, roleMiddleware, premiumMiddleware } from './middleware/auth';

// Load .env.local first, then fall back to .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: false });

const app = express();
const PORT = process.env.BACKEND_PORT || 3001;

// CORS — support comma-separated list of allowed origins
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow requests with no origin (e.g. curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
  })
);

// Error handler middleware (must be last)
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// Routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    message: 'Backend is running',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/info', (_req: Request, res: Response) => {
  res.json({
    name: 'Tor Backend API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    mongodb: process.env.MONGODB_URI ? 'configured' : 'not configured',
  });
});

// Auth routes
app.use('/api/auth',         authRoutes);
app.use('/api/businesses',   businessRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/worker',       workerRoutes);

// Admin-only route
app.get(
  '/api/admin',
  authMiddleware,
  roleMiddleware('admin', 'super-admin'),
  (_req: Request, res: Response) => {
    res.json({ message: 'Admin access granted' });
  }
);

// Premium feature route — requires authentication AND premium status
app.get(
  '/api/premium-feature',
  authMiddleware,
  premiumMiddleware,
  (_req: Request, res: Response) => {
    res.json({ message: 'Premium feature unlocked' });
  }
);

// Start server with MongoDB connection
const startServer = async () => {
  try {
    // Warn loudly if JWT_SECRET is weak or default
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.includes('dev_secret') || jwtSecret.includes('change_this')) {
      console.warn(
        '⚠️  WARNING: JWT_SECRET is weak or not set. Set a strong, random secret in .env.local before deploying to production.'
      );
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log(`🚀 Backend server listening on port ${PORT}`);
      console.log(`📡 MongoDB: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/tor-db'}`);
      console.log(`🔐 JWT Secret: ${jwtSecret ? 'configured' : 'using default (INSECURE)'}`);
      console.log(`📍 CORS Origins: ${allowedOrigins.join(', ')}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
