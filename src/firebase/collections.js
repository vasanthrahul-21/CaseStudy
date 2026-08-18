import { collection, doc } from 'firebase/firestore';
import { ref } from 'firebase/database';
import { db, rtdb } from './config';

// Firestore Collections
export const ambulancesCol = () => collection(db, 'ambulances');
export const hospitalsCol = () => collection(db, 'hospitals');
export const emergenciesCol = () => collection(db, 'emergencies');
export const patientsCol = () => collection(db, 'patients');
export const usersCol = () => collection(db, 'users');

export const ambulanceDoc = (id) => doc(db, 'ambulances', id);
export const hospitalDoc = (id) => doc(db, 'hospitals', id);
export const emergencyDoc = (id) => doc(db, 'emergencies', id);
export const patientDoc = (id) => doc(db, 'patients', id);
export const userDoc = (id) => doc(db, 'users', id);

// Realtime Database Refs
export const ambulancePositionRef = (id) => ref(rtdb, `ambulances/${id}/position`);
export const allAmbulancePositionsRef = () => ref(rtdb, 'ambulances');
export const emergencyTrackingRef = (id) => ref(rtdb, `emergencies/${id}/tracking`);
