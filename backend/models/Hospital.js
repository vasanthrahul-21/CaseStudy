import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    address: {
      type: String,
      required: true,
    },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    totalBeds: {
      type: Number,
      default: 100,
    },
    availableBeds: {
      type: Number,
      default: 45,
    },
    icu: {
      total: { type: Number, default: 20 },
      available: { type: Number, default: 8 },
    },
    generalBeds: {
      total: { type: Number, default: 60 },
      available: { type: Number, default: 30 },
    },
    emergencyRooms: {
      total: { type: Number, default: 10 },
      available: { type: Number, default: 4 },
    },
    ventilators: {
      total: { type: Number, default: 10 },
      available: { type: Number, default: 5 },
    },
    specialties: {
      type: [String],
      default: ['trauma', 'cardiology', 'general'],
    },
    contact: {
      type: String,
      default: '+91-4632-220108',
    },
    emergencyAvailable: {
      type: Boolean,
      default: true,
    },
    traumaCenter: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'HIGH_LOAD', 'FULL', 'MAINTENANCE'],
      default: 'ACTIVE',
    },
  },
  {
    timestamps: true,
  }
);

export const Hospital = mongoose.model('Hospital', hospitalSchema);
