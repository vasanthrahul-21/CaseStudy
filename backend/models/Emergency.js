import mongoose from 'mongoose';

const emergencySchema = new mongoose.Schema(
  {
    emergencyId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientName: {
      type: String,
      required: true,
    },
    patientPhone: {
      type: String,
      required: true,
    },
    patientAge: {
      type: Number,
      default: 35,
    },
    patientGender: {
      type: String,
      enum: ['male', 'female', 'other'],
      default: 'male',
    },
    emergencyType: {
      type: String,
      required: true,
      enum: ['cardiac', 'trauma', 'stroke', 'accident', 'fire', 'respiratory', 'maternity', 'general'],
      default: 'general',
    },
    severity: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      default: 'CRITICAL',
    },
    description: {
      type: String,
      default: '',
    },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, required: true },
    },
    ambulanceId: {
      type: String, // String ID matching Ambulance.ambulanceId
      default: null,
    },
    hospitalId: {
      type: String, // String ID matching Hospital.hospitalId
      default: null,
    },
    dispatcherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: [
        'PENDING',
        'DISPATCHED',
        'EN_ROUTE_TO_PATIENT',
        'ARRIVED_AT_PATIENT',
        'PATIENT_PICKED_UP',
        'EN_ROUTE_TO_HOSPITAL',
        'ARRIVED_AT_HOSPITAL',
        'UNDER_TREATMENT',
        'ADMITTED_ICU',
        'ADMITTED_GENERAL_WARD',
        'DISCHARGED',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'PENDING',
      index: true,
    },
    hospitalResponse: {
      type: String,
      enum: ['AWAITING', 'ACCEPTED', 'REJECTED_NO_CAPACITY'],
      default: 'AWAITING',
    },
    dispatchedAt: { type: Date, default: null },
    arrivedPatientAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    arrivedHospitalAt: { type: Date, default: null },
    treatmentStartedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    timeline: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Emergency = mongoose.model('Emergency', emergencySchema);
