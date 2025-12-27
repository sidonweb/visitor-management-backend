import "dotenv/config";
import express, { json, urlencoded } from 'express';
import cors from 'cors';
// import { $disconnect } from './config/database.js';
import errorHandler from './middleware/errorHandler.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import formLinkRoutes from './routes/formLinkRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import kioskRoutes from './routes/kioskRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  // origin: [process.env.FRONTEND_URL, process.env.KIOSK_URL, "http://192.168.1.68:5173"],
  origin: true,
  credentials: true
}));
app.use(json());
app.use(urlencoded({ extended: true }));

// Request logging middleware (development)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/form-links', formLinkRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/kiosk', kioskRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Visitor Management System API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      formLinks: '/api/form-links',
      appointments: '/api/appointments',
      kiosk: '/api/kiosk'
    }
  });
});

app.use('/api/superadmin', superAdminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await $disconnect();
  process.exit(0);
});

// process.on('SIGTERM', async () => {
//   console.log('\nShutting down gracefully...');
//   await $disconnect();
//   process.exit(0);
// });

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`💾 Database: Connected`);
});
