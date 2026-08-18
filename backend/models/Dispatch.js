import mongoose from 'mongoose';

const dispatchSchema = new mongoose.Schema(
  {
    emergencyId: {
      type: String,
      required: true,
      index: true,
    },
    recommendedAmbulanceId: {
      type: String,
      required: true,
    },
    assignedAmbulanceId: {
      type: String,
      required: true,
    },
    dispatcherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recommendedHospitalId: {
      type: String,
      required: true,
    },
    selectedHospitalId: {
      type: String,
      required: true,
    },
    overrideReason: {
      type: String,
      default: '',
    },
    calculatedDistanceKm: {
      type: Number,
      default: 0,
    },
    estimatedEtaMinutes: {
      type: Number,
      default: 5,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const Dispatch = mongoose.model('Dispatch', dispatchSchema);
