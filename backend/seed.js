import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { User } from './models/User.js';
import { DriverProfile } from './models/DriverProfile.js';
import { HospitalStaff } from './models/HospitalStaff.js';
import { Ambulance } from './models/Ambulance.js';
import { Hospital } from './models/Hospital.js';
import { Emergency } from './models/Emergency.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const SEED_AMBULANCES = [
  {
    ambulanceId: 'amb-kvp-001',
    name: 'Kovilpatti 108 Emergency Alpha',
    vehicleNumber: 'TN-69-AM-0108',
    driverName: 'R. Senthil Murugan',
    driverPhone: '+91-98421-10801',
    type: 'ADVANCED',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.1726, lng: 77.8687 },
    speed: 0,
    heading: 45,
    baseLocation: 'Old Bus Stand, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-002',
    name: 'GH Emergency Care Unit-2',
    vehicleNumber: 'TN-69-AM-0109',
    driverName: 'M. Karuppasamy',
    driverPhone: '+91-98421-10802',
    type: 'ICU',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.1785, lng: 77.8724 },
    speed: 0,
    heading: 90,
    baseLocation: 'Govt Hospital Road, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-003',
    name: 'NH-44 Highway Patrol Ambulance',
    vehicleNumber: 'TN-69-AM-0110',
    driverName: 'P. Veluchamy',
    driverPhone: '+91-98421-10803',
    type: 'ADVANCED',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.165, lng: 77.859 },
    speed: 0,
    heading: 180,
    baseLocation: 'NH44 Toll Plaza, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-004',
    name: 'Lakshmi Hospital Cardiac Response',
    vehicleNumber: 'TN-69-AM-0111',
    driverName: 'S. Muthu Kumar',
    driverPhone: '+91-98421-10804',
    type: 'CARDIAC',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.176, lng: 77.863 },
    speed: 0,
    heading: 270,
    baseLocation: 'Main Bazaar, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-005',
    name: 'Inam Maniyachi Emergency Unit',
    vehicleNumber: 'TN-69-AM-0112',
    driverName: 'K. Balakrishnan',
    driverPhone: '+91-98421-10805',
    type: 'BASIC',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.183, lng: 77.876 },
    speed: 0,
    heading: 0,
    baseLocation: 'Inam Maniyachi, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-006',
    name: 'Pandavarmangalam Rapid Response',
    vehicleNumber: 'TN-69-AM-0113',
    driverName: 'T. Ganesan',
    driverPhone: '+91-98421-10806',
    type: 'BASIC',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.168, lng: 77.874 },
    speed: 0,
    heading: 120,
    baseLocation: 'Pandavarmangalam, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-007',
    name: 'Ettayapuram Road Critical Care',
    vehicleNumber: 'TN-69-AM-0114',
    driverName: 'A. Subbiah',
    driverPhone: '+91-98421-10807',
    type: 'ADVANCED',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.171, lng: 77.882 },
    speed: 0,
    heading: 60,
    baseLocation: 'Ettayapuram Road, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-008',
    name: 'Ilaiyarasanandal Rural Ambulance',
    vehicleNumber: 'TN-69-AM-0115',
    driverName: 'N. Ramar',
    driverPhone: '+91-98421-10808',
    type: 'BASIC',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.192, lng: 77.855 },
    speed: 0,
    heading: 300,
    baseLocation: 'Ilaiyarasanandal Road',
  },
  {
    ambulanceId: 'amb-kvp-009',
    name: 'Railway Feeder Emergency Unit',
    vehicleNumber: 'TN-69-AM-0116',
    driverName: 'M. Anand',
    driverPhone: '+91-98421-10809',
    type: 'ADVANCED',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.174, lng: 77.866 },
    speed: 0,
    heading: 15,
    baseLocation: 'Railway Feeder Road, Kovilpatti',
  },
  {
    ambulanceId: 'amb-kvp-010',
    name: 'Kayathar Highway Ambulance 108',
    vehicleNumber: 'TN-69-AM-0117',
    driverName: 'V. Sundaram',
    driverPhone: '+91-98421-10810',
    type: 'ICU',
    status: 'AVAILABLE',
    online: true,
    currentLocation: { lat: 9.155, lng: 77.852 },
    speed: 0,
    heading: 190,
    baseLocation: 'Kayathar Junction (NH44 South)',
  },
];

const SEED_HOSPITALS = [
  {
    hospitalId: 'hosp-kvp-001',
    name: 'Govt. District Headquarters Hospital (GH)',
    address: 'Hospital Road, Kovilpatti, Tamil Nadu 628501',
    location: { lat: 9.1785, lng: 77.8724 },
    totalBeds: 250,
    availableBeds: 85,
    icu: { total: 30, available: 12 },
    generalBeds: { total: 180, available: 60 },
    emergencyRooms: { total: 15, available: 5 },
    ventilators: { total: 20, available: 8 },
    specialties: ['trauma', 'cardiology', 'stroke', 'accident', 'maternity', 'general'],
    contact: '+91-4632-220108',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-002',
    name: 'Lakshmi Hospital & Heart Center',
    address: 'Main Bazaar, Kovilpatti, Tamil Nadu 628501',
    location: { lat: 9.1755, lng: 77.8652 },
    totalBeds: 120,
    availableBeds: 42,
    icu: { total: 20, available: 7 },
    generalBeds: { total: 80, available: 30 },
    emergencyRooms: { total: 8, available: 3 },
    ventilators: { total: 12, available: 2 },
    specialties: ['cardiology', 'respiratory', 'general'],
    contact: '+91-4632-221234',
    emergencyAvailable: true,
    traumaCenter: false,
  },
  {
    hospitalId: 'hosp-kvp-003',
    name: 'Padma Hospital & Research Centre',
    address: 'Near Old Bus Stand, Kovilpatti, Tamil Nadu 628501',
    location: { lat: 9.1712, lng: 77.8695 },
    totalBeds: 90,
    availableBeds: 30,
    icu: { total: 15, available: 5 },
    generalBeds: { total: 60, available: 20 },
    emergencyRooms: { total: 6, available: 2 },
    ventilators: { total: 8, available: 3 },
    specialties: ['trauma', 'orthopedics', 'stroke', 'general'],
    contact: '+91-4632-222567',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-004',
    name: 'Dr. Ramasamy Memorial Hospital',
    address: 'Inam Maniyachi, Kovilpatti, Tamil Nadu 628502',
    location: { lat: 9.184, lng: 77.878 },
    totalBeds: 70,
    availableBeds: 25,
    icu: { total: 10, available: 3 },
    generalBeds: { total: 50, available: 18 },
    emergencyRooms: { total: 5, available: 2 },
    ventilators: { total: 5, available: 2 },
    specialties: ['pediatrics', 'maternity', 'general'],
    contact: '+91-4632-223890',
    emergencyAvailable: true,
    traumaCenter: false,
  },
  {
    hospitalId: 'hosp-kvp-005',
    name: 'A.R. Multispeciality Hospital',
    address: 'Ettayapuram Road, Kovilpatti, Tamil Nadu 628501',
    location: { lat: 9.1695, lng: 77.876 },
    totalBeds: 100,
    availableBeds: 38,
    icu: { total: 18, available: 6 },
    generalBeds: { total: 70, available: 28 },
    emergencyRooms: { total: 6, available: 2 },
    ventilators: { total: 10, available: 2 },
    specialties: ['cardiology', 'trauma', 'accident', 'stroke'],
    contact: '+91-4632-224112',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-006',
    name: 'Annai Velankanni Hospital',
    address: 'Pandavarmangalam, Kovilpatti, Tamil Nadu 628502',
    location: { lat: 9.166, lng: 77.871 },
    totalBeds: 60,
    availableBeds: 22,
    icu: { total: 8, available: 2 },
    generalBeds: { total: 45, available: 16 },
    emergencyRooms: { total: 4, available: 2 },
    ventilators: { total: 4, available: 2 },
    specialties: ['maternity', 'general', 'pediatrics'],
    contact: '+91-4632-225334',
    emergencyAvailable: true,
    traumaCenter: false,
  },
  {
    hospitalId: 'hosp-kvp-007',
    name: 'St. Joseph Hospital & Emergency Care',
    address: 'Railway Feeder Road, Kovilpatti, Tamil Nadu 628501',
    location: { lat: 9.1735, lng: 77.864 },
    totalBeds: 80,
    availableBeds: 35,
    icu: { total: 12, available: 4 },
    generalBeds: { total: 55, available: 25 },
    emergencyRooms: { total: 6, available: 3 },
    ventilators: { total: 6, available: 3 },
    specialties: ['trauma', 'accident', 'burns', 'general'],
    contact: '+91-4632-226556',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-008',
    name: 'Santhosh Heart & Trauma Centre',
    address: 'NH44 Bypass, Kovilpatti, Tamil Nadu 628503',
    location: { lat: 9.162, lng: 77.857 },
    totalBeds: 110,
    availableBeds: 45,
    icu: { total: 25, available: 9 },
    generalBeds: { total: 70, available: 30 },
    emergencyRooms: { total: 10, available: 4 },
    ventilators: { total: 15, available: 2 },
    specialties: ['cardiology', 'trauma', 'accident', 'stroke'],
    contact: '+91-4632-227778',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-009',
    name: 'Government Hospital Ettayapuram',
    address: 'Ettayapuram Main Road, Ettayapuram 628902',
    location: { lat: 9.148, lng: 77.995 },
    totalBeds: 150,
    availableBeds: 60,
    icu: { total: 15, available: 6 },
    generalBeds: { total: 110, available: 45 },
    emergencyRooms: { total: 8, available: 4 },
    ventilators: { total: 8, available: 5 },
    specialties: ['trauma', 'general', 'maternity'],
    contact: '+91-4632-271234',
    emergencyAvailable: true,
    traumaCenter: true,
  },
  {
    hospitalId: 'hosp-kvp-010',
    name: 'Government Primary Health & Trauma Unit',
    address: 'NH44, Kayathar, Tamil Nadu 628952',
    location: { lat: 9.062, lng: 77.785 },
    totalBeds: 80,
    availableBeds: 32,
    icu: { total: 10, available: 4 },
    generalBeds: { total: 60, available: 24 },
    emergencyRooms: { total: 5, available: 2 },
    ventilators: { total: 5, available: 2 },
    specialties: ['trauma', 'accident', 'general'],
    contact: '+91-4632-281456',
    emergencyAvailable: true,
    traumaCenter: true,
  },
];

async function seedData() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB Atlas');

    // Clean existing seed collections
    await Ambulance.deleteMany({});
    await Hospital.deleteMany({});
    await Emergency.deleteMany({});

    console.log('Seeding 10 Ambulances...');
    await Ambulance.insertMany(SEED_AMBULANCES);

    console.log('Seeding 10 Hospitals...');
    await Hospital.insertMany(SEED_HOSPITALS);

    // Upsert default users for demo
    const defaultPasswordHash = await User.hashPassword('demo1234');

    // 1. Super Admin
    await User.findOneAndUpdate(
      { email: 'admin@emergency.net' },
      {
        name: 'State Health Commissioner (Super Admin)',
        email: 'admin@emergency.net',
        phone: '+91-99400-00001',
        passwordHash: defaultPasswordHash,
        role: 'ADMIN',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // 2. Dispatcher (Verified)
    await User.findOneAndUpdate(
      { email: 'dispatcher@emergency.net' },
      {
        name: 'Chief Dispatcher Murugesan',
        email: 'dispatcher@emergency.net',
        phone: '+91-99400-00002',
        passwordHash: defaultPasswordHash,
        role: 'DISPATCHER',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // 3. Driver (Verified)
    const verifiedDriver = await User.findOneAndUpdate(
      { email: 'driver@emergency.net' },
      {
        name: 'R. Senthil Murugan (Driver)',
        email: 'driver@emergency.net',
        phone: '+91-98421-10801',
        passwordHash: defaultPasswordHash,
        role: 'DRIVER',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    await DriverProfile.deleteMany({});

    await DriverProfile.create({
      userId: verifiedDriver._id,
      driverId: 'DRV-1081',
      organization: 'Tamil Nadu 108 Emergency Ambulance Services',
      licenseNumber: 'TN-69-2015-DL-83921',
      assignedAmbulanceId: 'amb-kvp-001',
      experienceYears: 7,
      documents: [
        {
          docType: 'DRIVING_LICENSE',
          docName: 'Commercial Driver License Copy',
          docUrl: '/uploads/sample-license.pdf',
        },
      ],
    });

    // Link ambulance amb-kvp-001 to this driver
    await Ambulance.findOneAndUpdate(
      { ambulanceId: 'amb-kvp-001' },
      { driverUserId: verifiedDriver._id, driverName: verifiedDriver.name, driverPhone: verifiedDriver.phone }
    );

    // 4. Pending Driver for Admin review demo
    const pendingDriver = await User.findOneAndUpdate(
      { email: 'pending.driver@emergency.net' },
      {
        name: 'Arun Kumar (New Driver Applicant)',
        email: 'pending.driver@emergency.net',
        phone: '+91-98421-99999',
        passwordHash: defaultPasswordHash,
        role: 'DRIVER',
        status: 'PENDING',
      },
      { upsert: true, new: true }
    );

    await DriverProfile.findOneAndUpdate(
      { userId: pendingDriver._id },
      {
        userId: pendingDriver._id,
        driverId: 'DRV-9999',
        organization: 'Kovilpatti Private EMS Fleet',
        licenseNumber: 'TN-69-2022-DL-00911',
        experienceYears: 4,
        documents: [
          {
            docType: 'DRIVING_LICENSE',
            docName: 'Commercial Heavy Driver License',
            docUrl: '/uploads/sample-license.pdf',
          },
          {
            docType: 'IDENTITY_PROOF',
            docName: 'Aadhaar ID Card Verification',
            docUrl: '/uploads/sample-aadhaar.pdf',
          },
          {
            docType: 'ORGANIZATION_PROOF',
            docName: 'EMS Employment Certificate',
            docUrl: '/uploads/sample-org.pdf',
          },
        ],
      },
      { upsert: true, new: true }
    );

    // 5. Hospital Staff (Verified - linked to Govt GH hosp-kvp-001)
    const verifiedStaff = await User.findOneAndUpdate(
      { email: 'hospital@emergency.net' },
      {
        name: 'Dr. K. Anitha (Emergency Coordinator)',
        email: 'hospital@emergency.net',
        phone: '+91-99400-00003',
        passwordHash: defaultPasswordHash,
        role: 'HOSPITAL_STAFF',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // 6. Pending Hospital Staff for Admin review demo
    const pendingStaff = await User.findOneAndUpdate(
      { email: 'pending.staff@emergency.net' },
      {
        name: 'Dr. Rajesh Kannan (Doctor Applicant)',
        email: 'pending.staff@emergency.net',
        phone: '+91-99400-88888',
        passwordHash: defaultPasswordHash,
        role: 'HOSPITAL_STAFF',
        status: 'PENDING',
      },
      { upsert: true, new: true }
    );

    await HospitalStaff.deleteMany({});

    await HospitalStaff.create({
      userId: verifiedStaff._id,
      hospitalId: 'hosp-kvp-001',
      employeeId: 'GH-KVP-DOC-102',
      staffRole: 'EMERGENCY_COORDINATOR',
      department: 'Emergency Trauma & Critical Care Department',
      professionalId: 'TNMC-REG-2012-78491',
      documents: [
        {
          docType: 'PROFESSIONAL_CREDENTIAL',
          docName: 'Tamil Nadu Medical Council Registration Certificate',
          docUrl: '/uploads/sample-medical-reg.pdf',
        },
      ],
    });

    await HospitalStaff.create({
      userId: pendingStaff._id,
      hospitalId: 'hosp-kvp-002',
      employeeId: 'LAK-ICU-882',
      staffRole: 'ICU_STAFF',
      department: 'Intensive Cardiac Care Unit (ICCU)',
      professionalId: 'TNNC-NURSE-2019-44129',
      documents: [
        {
          docType: 'EMPLOYEE_PROOF',
          docName: 'Hospital Authorization & Identity Card',
          docUrl: '/uploads/sample-hospital-id.pdf',
        },
      ],
    });

    console.log('✅ Database seeded successfully with 10 Ambulances, 10 Hospitals, Super Admin, Dispatcher, Driver & Hospital Staff!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seedData();
