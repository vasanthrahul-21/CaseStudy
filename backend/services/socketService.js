import { Ambulance } from '../models/Ambulance.js';
import { Emergency } from '../models/Emergency.js';

let ioInstance = null;

export const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected to Socket.IO: ${socket.id}`);

    // Join specific rooms based on role or emergency
    socket.on('join:room', (roomName) => {
      socket.join(roomName);
      console.log(`📡 Socket ${socket.id} joined room: ${roomName}`);
    });

    // Driver location update stream
    socket.on('driver:location:update', async (data) => {
      const { ambulanceId, lat, lng, speed, heading } = data;
      if (!ambulanceId || lat === undefined || lng === undefined) return;

      try {
        // Update database with latest coordinates
        const ambulance = await Ambulance.findOneAndUpdate(
          { ambulanceId },
          {
            'currentLocation.lat': lat,
            'currentLocation.lng': lng,
            speed: speed || 0,
            heading: heading || 0,
            lastUpdated: new Date(),
          },
          { new: true }
        );

        if (ambulance) {
          // Broadcast live location to map subscribers and patient tracking room
          io.emit('ambulance:location:changed', {
            ambulanceId,
            currentLocation: { lat, lng },
            speed: speed || 0,
            heading: heading || 0,
            status: ambulance.status,
          });

          if (ambulance.currentEmergencyId) {
            io.to(`emergency:${ambulance.currentEmergencyId}`).emit('tracking:location', {
              ambulanceId,
              currentLocation: { lat, lng },
              speed: speed || 0,
              heading: heading || 0,
              status: ambulance.status,
            });
          }
        }
      } catch (err) {
        console.error('Error updating live ambulance location:', err.message);
      }
    });

    // Driver toggle online/offline
    socket.on('driver:status:toggle', async ({ ambulanceId, online }) => {
      try {
        const amb = await Ambulance.findOneAndUpdate(
          { ambulanceId },
          {
            online,
            status: online ? 'AVAILABLE' : 'OFFLINE',
            lastUpdated: new Date(),
          },
          { new: true }
        );
        if (amb) {
          io.emit('ambulance:status:changed', amb);
        }
      } catch (err) {
        console.error('Error toggling ambulance online status:', err.message);
      }
    });

    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO not initialized');
  }
  return ioInstance;
};
