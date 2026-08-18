import mongoose from 'mongoose';

const driverProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    driverId: {
      type: String,
      required: true,
      unique: true,
    },
    organization: {
      type: String,
      required: true,
      default: 'Tamil Nadu 108 Emergency Ambulance Services',
    },
    licenseNumber: {
      type: String,
      required: true,
      default: 'TN-69-DL-001',
    },
    licenseExpiry: {
      type: String,
      default: '2030-12-31',
    },
    experienceYears: {
      type: Number,
      default: 3,
    },
    assignedAmbulanceId: {
      type: String,
      default: null,
    },
    documents: [
      {
        docType: {
          type: String,
          default: 'IDENTITY_PROOF',
        },
        docName: {
          type: String,
          required: true,
        },
        docUrl: {
          type: String,
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const DriverProfile = mongoose.model('DriverProfile', driverProfileSchema);
