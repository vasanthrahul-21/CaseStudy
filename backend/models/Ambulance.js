import mongoose from 'mongoose';

const ambulanceSchema = new mongoose.Schema(
  {
    ambulanceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    vehicleNumber: {
      type: String,
      required: true,
    },
    driverName: {
      type: String,
      required: true,
    },
    driverPhone: {
      type: String,
      default: '+91-98421-10801',
    },
    driverUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: ['ADVANCED', 'BASIC', 'NEONATAL', 'CARDIAC', 'ICU'],
      default: 'ADVANCED',
    },
    status: {
      type: String,
      enum: [
        'OFFLINE',
        'AVAILABLE',
        'ASSIGNED',
        'EN_ROUTE_TO_PATIENT',
        'ARRIVED_AT_PATIENT',
        'PATIENT_PICKED_UP',
        'EN_ROUTE_TO_HOSPITAL',
        'ARRIVED_AT_HOSPITAL',
      ],
      default: 'AVAILABLE',
      index: true,
    },
    online: {
      type: Boolean,
      default: true,
    },
    currentLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    heading: {
      type: Number,
      default: 0,
    },
    speed: {
      type: Number,
      default: 0,
    },
    baseLocation: {
      type: String,
      default: 'Kovilpatti Hub',
    },
    currentEmergencyId: {
      type: String,
      default: null,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const Ambulance = mongoose.model('Ambulance', ambulanceSchema);
