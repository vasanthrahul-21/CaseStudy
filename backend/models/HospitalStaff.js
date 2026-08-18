import mongoose from 'mongoose';

const hospitalStaffSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    hospitalId: {
      type: String,
      required: true,
      index: true,
    },
    employeeId: {
      type: String,
      required: true,
      default: 'EMP-001',
    },
    staffRole: {
      type: String,
      required: true,
      default: 'EMERGENCY_COORDINATOR',
    },
    department: {
      type: String,
      required: true,
      default: 'Emergency & Trauma Care',
    },
    professionalId: {
      type: String,
      required: true,
      default: 'MED-REG-001',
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

export const HospitalStaff = mongoose.model('HospitalStaff', hospitalStaffSchema);
