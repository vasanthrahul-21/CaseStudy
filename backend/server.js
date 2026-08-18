import dns from 'node:dns';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dns.setServers([
  '8.8.8.8',
  '8.8.4.4'
]);


import { connectDB } from './config/db.js';
import { initSocket } from './services/socketService.js';

// Route imports
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import driverRoutes from './routes/driver.js';
import hospitalRoutes from './routes/hospital.js';
import dispatcherRoutes from './routes/dispatcher.js';
import emergencyRoutes from './routes/emergency.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

// Error safeguards to keep server always alive
process.on('uncaughtException', (err) => {
  console.error('⚠️ Uncaught Exception trapped:', err.message);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection trapped:', reason);
});

const app = express();
const server = http.createServer(app);

// Connect to MongoDB Atlas
connectDB();

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:3000',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH'],
  },
});
initSocket(io);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api/dispatcher', dispatcherRoutes);
app.use('/api/emergency', emergencyRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'EmergencyNet Backend API & Real-time Layer',
    database: 'MongoDB Atlas',
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 EmergencyNet Backend Server running on port ${PORT} (http://localhost:${PORT})`);
  console.log(`📡 Socket.IO Real-time Engine initialized and listening for events`);
});
