import {
  getDocs,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ambulancesCol,
  hospitalsCol,
  ambulanceDoc,
  hospitalDoc,
} from '../firebase/collections';
import { seedAmbulancePositions } from './gpsSimulator';

// 10 Ambulance Drivers in and around Kovilpatti Town & nearby towns (Tamil Nadu)
export const DEMO_AMBULANCES = [
  {
    id: 'amb-kvp-001',
    name: 'Kovilpatti 108 Emergency Alpha',
    vehicleNumber: 'TN-69-AM-1081',
    driverName: 'Muthukumar P',
    phone: '+91-9442112233',
    locationName: 'Old Bus Stand, Kovilpatti',
    status: 'available',
    lat: 9.1712,
    lng: 77.8665,
  },
  {
    id: 'amb-kvp-002',
    name: 'Apollo Rapid Care Unit',
    vehicleNumber: 'TN-69-AM-2022',
    driverName: 'Senthil Murugan',
    phone: '+91-9442114455',
    locationName: 'Inam Maniyachi Main Road',
    status: 'available',
    lat: 9.1765,
    lng: 77.8732,
  },
  {
    id: 'amb-kvp-003',
    name: 'Kovilpatti GH Trauma Lifeline',
    vehicleNumber: 'TN-69-AM-3033',
    driverName: 'Ramachandran K',
    phone: '+91-9442116677',
    locationName: 'Headquarters GH Campus',
    status: 'available',
    lat: 9.1680,
    lng: 77.8620,
  },
  {
    id: 'amb-kvp-004',
    name: 'NH44 Highway LifeSupport Van',
    vehicleNumber: 'TN-69-AM-4044',
    driverName: 'Anandha Kumar V',
    phone: '+91-9442118899',
    locationName: 'New Bus Stand Bypass, Kovilpatti',
    status: 'available',
    lat: 9.1840,
    lng: 77.8830,
  },
  {
    id: 'amb-kvp-005',
    name: 'Pandavarmangalam Community Ambulance',
    vehicleNumber: 'TN-69-AM-5055',
    driverName: 'Balasubramanian S',
    phone: '+91-9442120011',
    locationName: 'Pandavarmangalam Junction',
    status: 'available',
    lat: 9.1925,
    lng: 77.8635,
  },
  {
    id: 'amb-kvp-006',
    name: 'Ettayapuram Express Ambulance',
    vehicleNumber: 'TN-69-AM-6066',
    driverName: 'Vigneshwaran M',
    phone: '+91-9442122233',
    locationName: 'Ettayapuram Town Center',
    status: 'available',
    lat: 9.1510,
    lng: 77.9890,
  },
  {
    id: 'amb-kvp-007',
    name: 'Kayathar Highway Emergency Unit',
    vehicleNumber: 'TN-69-AM-7077',
    driverName: 'Selva Pandian T',
    phone: '+91-9442124455',
    locationName: 'Kayathar Toll Plaza / NH44',
    status: 'available',
    lat: 9.0720,
    lng: 77.7890,
  },
  {
    id: 'amb-kvp-008',
    name: 'Kalugumalai HillCare Unit',
    vehicleNumber: 'TN-69-AM-8088',
    driverName: 'Gurusamy N',
    phone: '+91-9442126677',
    locationName: 'Kalugumalai Main Road',
    status: 'available',
    lat: 9.1465,
    lng: 77.7120,
  },
  {
    id: 'amb-kvp-009',
    name: 'Nalattinputhur Rapid Response',
    vehicleNumber: 'TN-69-AM-9099',
    driverName: 'Arumugam K',
    phone: '+91-9442128899',
    locationName: 'Nalattinputhur Junction',
    status: 'available',
    lat: 9.2290,
    lng: 77.8870,
  },
  {
    id: 'amb-kvp-010',
    name: 'Ilayarasanendal Lifeline Van',
    vehicleNumber: 'TN-69-AM-1010',
    driverName: 'Marimuthu R',
    phone: '+91-9442130011',
    locationName: 'Ilayarasanendal Feeder Center',
    status: 'available',
    lat: 9.2590,
    lng: 77.9210,
  },
];

// 10 Hospitals in and around Kovilpatti Town
export const DEMO_HOSPITALS = [
  {
    id: 'hosp-kvp-001',
    name: 'Govt. District Headquarters Hospital (GH)',
    address: 'Hospital Road, Kovilpatti, Tamil Nadu',
    lat: 9.1678,
    lng: 77.8615,
    totalBeds: 350,
    availableBeds: 142,
    specialties: ['trauma', 'general', 'maternity', 'cardiology', 'stroke', 'accident'],
    contact: '+91-4632-220222',
    rating: 4.7,
  },
  {
    id: 'hosp-kvp-002',
    name: 'Lakshmi Hospital & Heart Center',
    address: 'Kathiresan Kovil Road, Kovilpatti',
    lat: 9.1742,
    lng: 77.8698,
    totalBeds: 85,
    availableBeds: 34,
    specialties: ['cardiology', 'general', 'maternity', 'respiratory'],
    contact: '+91-4632-221555',
    rating: 4.8,
  },
  {
    id: 'hosp-kvp-003',
    name: 'Padma Hospital & Research Centre',
    address: 'Ettayapuram Road, Kovilpatti',
    lat: 9.1710,
    lng: 77.8765,
    totalBeds: 100,
    availableBeds: 42,
    specialties: ['orthopedics', 'trauma', 'general', 'accident'],
    contact: '+91-4632-223456',
    rating: 4.6,
  },
  {
    id: 'hosp-kvp-004',
    name: 'Dr. Ramasamy Memorial Hospital',
    address: 'Sathur Road, Inam Maniyachi, Kovilpatti',
    lat: 9.1812,
    lng: 77.8745,
    totalBeds: 65,
    availableBeds: 26,
    specialties: ['neurology', 'stroke', 'cardiology', 'general'],
    contact: '+91-4632-230987',
    rating: 4.8,
  },
  {
    id: 'hosp-kvp-005',
    name: 'A.R. Multispeciality Hospital',
    address: 'Opp. New Bus Stand, Kovilpatti',
    lat: 9.1835,
    lng: 77.8825,
    totalBeds: 90,
    availableBeds: 38,
    specialties: ['trauma', 'accident', 'respiratory', 'cardiology'],
    contact: '+91-4632-234567',
    rating: 4.7,
  },
  {
    id: 'hosp-kvp-006',
    name: 'Annai Velankanni Hospital',
    address: 'Main Road, Pandavarmangalam, Kovilpatti',
    lat: 9.1895,
    lng: 77.8640,
    totalBeds: 55,
    availableBeds: 21,
    specialties: ['maternity', 'pediatrics', 'general', 'respiratory'],
    contact: '+91-4632-228765',
    rating: 4.5,
  },
  {
    id: 'hosp-kvp-007',
    name: 'St. Joseph Hospital & Emergency Care',
    address: 'Pasuvanthanai Road, Kovilpatti',
    lat: 9.1650,
    lng: 77.8740,
    totalBeds: 70,
    availableBeds: 29,
    specialties: ['general', 'respiratory', 'trauma', 'fire'],
    contact: '+91-4632-225678',
    rating: 4.4,
  },
  {
    id: 'hosp-kvp-008',
    name: 'Santhosh Heart & Trauma Centre',
    address: 'NH44 Bypass Road, Kovilpatti',
    lat: 9.1780,
    lng: 77.8870,
    totalBeds: 80,
    availableBeds: 33,
    specialties: ['cardiology', 'accident', 'trauma', 'stroke'],
    contact: '+91-4632-241234',
    rating: 4.9,
  },
  {
    id: 'hosp-kvp-009',
    name: 'Government Hospital Ettayapuram',
    address: 'Raja Street, Ettayapuram, Tamil Nadu',
    lat: 9.1472,
    lng: 77.9960,
    totalBeds: 120,
    availableBeds: 52,
    specialties: ['general', 'trauma', 'maternity', 'accident'],
    contact: '+91-4632-271234',
    rating: 4.5,
  },
  {
    id: 'hosp-kvp-010',
    name: 'Government Primary Health & Trauma Unit',
    address: 'Madurai-Tirunelveli NH44 Highway, Kayathar',
    lat: 9.0675,
    lng: 77.7860,
    totalBeds: 95,
    availableBeds: 44,
    specialties: ['accident', 'trauma', 'general', 'fire'],
    contact: '+91-4632-261234',
    rating: 4.4,
  },
];

export async function seedDemoData() {
  try {
    console.log('Seeding / refreshing Kovilpatti demo ambulances & hospitals...');

    // Upsert ambulances in Firestore
    for (const amb of DEMO_AMBULANCES) {
      const { id, ...data } = amb;
      await setDoc(ambulanceDoc(id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
    }

    // Upsert hospitals in Firestore
    for (const hosp of DEMO_HOSPITALS) {
      const { id, ...data } = hosp;
      await setDoc(hospitalDoc(id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
    }

    // Seed RTDB positions
    await seedAmbulancePositions(DEMO_AMBULANCES);

    console.log('✅ 10 Kovilpatti Ambulances & 10 Hospitals successfully synchronized in Firebase!');
  } catch (err) {
    console.error('Error seeding demo data (using in-memory fallback if Firestore offline):', err);
  }
}

// DEMO_AMBULANCES and DEMO_HOSPITALS are exported inline above
