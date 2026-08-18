import {
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { set, onValue, off } from 'firebase/database';
import {
  ambulancesCol,
  hospitalsCol,
  emergenciesCol,
  ambulanceDoc,
  hospitalDoc,
  emergencyDoc,
  ambulancePositionRef,
  emergencyTrackingRef,
} from '../firebase/collections';
import { DEMO_AMBULANCES, DEMO_HOSPITALS } from './seedData';

// Kovilpatti Town Center Default Coordinates (Tamil Nadu)
export const DEFAULT_MAP_CENTER = { lat: 9.1726, lng: 77.8687 };

// ─── Haversine Distance (km) ────────────────────────────────────────────────
export function haversineDistance(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return 0;
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Get Sorted Ambulances by Distance from User (km) ───────────────────────
export async function getSortedAmbulancesByDistance(lat, lng) {
  let allAmbs = [];
  try {
    const snap = await getDocs(ambulancesCol());
    if (!snap.empty) {
      allAmbs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
      allAmbs = DEMO_AMBULANCES;
    }
  } catch (err) {
    console.warn('Using local ambulance list:', err);
    allAmbs = DEMO_AMBULANCES;
  }

  // Calculate distance & ETA for all ambulances
  const ambulancesWithDistance = allAmbs.map((amb) => {
    const distanceKm = haversineDistance(lat, lng, amb.lat, amb.lng);
    // Estimated response time (average 35-40 km/h in suburban/town traffic)
    const etaMinutes = Math.max(2, Math.ceil((distanceKm / 38) * 60));
    return {
      ...amb,
      distance: distanceKm,
      distanceFormatted: distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(2)} km`,
      eta: etaMinutes,
    };
  });

  // Sort ascending by distance (closest first)
  ambulancesWithDistance.sort((a, b) => a.distance - b.distance);

  return ambulancesWithDistance;
}

// ─── Get Nearest Available Ambulance ────────────────────────────────────────
export async function getNearestAmbulance(lat, lng) {
  const sorted = await getSortedAmbulancesByDistance(lat, lng);
  const available = sorted.filter((a) => a.status === 'available');
  return available.length > 0 ? available[0] : sorted[0] || null;
}

// ─── Get Nearest Available Hospital ─────────────────────────────────────────
export async function getNearestHospital(lat, lng, specialty = null) {
  let allHosps = [];
  try {
    const snap = await getDocs(hospitalsCol());
    if (!snap.empty) {
      allHosps = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
      allHosps = DEMO_HOSPITALS;
    }
  } catch (err) {
    console.warn('Using local hospital list:', err);
    allHosps = DEMO_HOSPITALS;
  }

  const hospitalsWithDist = allHosps.map((hosp) => {
    const dist = haversineDistance(lat, lng, hosp.lat, hosp.lng);
    const etaMinutes = Math.max(3, Math.ceil((dist / 38) * 60));
    return {
      ...hosp,
      distance: dist,
      distanceFormatted: dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(2)} km`,
      eta: etaMinutes,
    };
  });

  // Filter available beds if possible
  const withBeds = hospitalsWithDist.filter((h) => (h.availableBeds || 0) > 0);
  const candidates = withBeds.length > 0 ? withBeds : hospitalsWithDist;

  // Filter specialty if requested
  if (specialty) {
    const matched = candidates.filter((h) => h.specialties?.includes(specialty));
    if (matched.length > 0) {
      matched.sort((a, b) => a.distance - b.distance);
      return matched[0];
    }
  }

  candidates.sort((a, b) => a.distance - b.distance);
  return candidates[0] || null;
}

// ─── Dispatch Ambulance ──────────────────────────────────────────────────────
export async function dispatchAmbulance(ambulanceId, emergencyId, hospitalId) {
  try {
    // Update ambulance status in Firestore
    await updateDoc(ambulanceDoc(ambulanceId), {
      status: 'dispatched',
      currentEmergencyId: emergencyId,
      updatedAt: serverTimestamp(),
    });
  } catch (e) {
    console.warn('Firestore ambulance update notice:', e.message);
  }

  try {
    // Update emergency status in Firestore
    await updateDoc(emergencyDoc(emergencyId), {
      status: 'dispatched',
      ambulanceId,
      hospitalId,
      dispatchedAt: serverTimestamp(),
    });
  } catch (e) {
    console.warn('Firestore emergency update notice:', e.message);
  }

  // Update hospital available beds
  if (hospitalId) {
    try {
      const snap = await getDocs(hospitalsCol());
      snap.forEach(async (docSnap) => {
        if (docSnap.id === hospitalId) {
          const data = docSnap.data();
          await updateDoc(hospitalDoc(hospitalId), {
            availableBeds: Math.max(0, (data.availableBeds || 1) - 1),
          });
        }
      });
    } catch (e) {
      console.warn('Hospital beds update notice:', e.message);
    }
  }
}

// ─── Create Emergency ────────────────────────────────────────────────────────
export async function createEmergency(data) {
  try {
    const docRef = await addDoc(emergenciesCol(), {
      ...data,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (e) {
    console.warn('Firestore addDoc fallback:', e.message);
    return `emg-${Date.now()}`;
  }
}

// ─── Get All Ambulances ──────────────────────────────────────────────────────
export async function getAllAmbulances() {
  try {
    const snap = await getDocs(ambulancesCol());
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (e) {
    console.warn('Using default demo ambulances:', e.message);
  }
  return DEMO_AMBULANCES;
}

// ─── Get All Hospitals ───────────────────────────────────────────────────────
export async function getAllHospitals() {
  try {
    const snap = await getDocs(hospitalsCol());
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (e) {
    console.warn('Using default demo hospitals:', e.message);
  }
  return DEMO_HOSPITALS;
}

// ─── Update Ambulance Position in RTDB ──────────────────────────────────────
export async function updateAmbulancePosition(ambulanceId, lat, lng, heading = 0) {
  try {
    await set(ambulancePositionRef(ambulanceId), {
      lat,
      lng,
      heading,
      speed: Math.random() * 50 + 25,
      timestamp: Date.now(),
    });
  } catch (e) {
    console.warn('RTDB position update notice:', e.message);
  }
}

// ─── Subscribe to Ambulance Position ────────────────────────────────────────
export function subscribeToAmbulancePosition(ambulanceId, callback) {
  try {
    const posRef = ambulancePositionRef(ambulanceId);
    onValue(posRef, (snap) => callback(snap.val()));
    return () => off(posRef);
  } catch (e) {
    return () => {};
  }
}

// ─── Subscribe to Emergency Tracking ────────────────────────────────────────
export function subscribeToEmergencyTracking(emergencyId, callback) {
  try {
    const trackRef = emergencyTrackingRef(emergencyId);
    onValue(trackRef, (snap) => callback(snap.val()));
    return () => off(trackRef);
  } catch (e) {
    return () => {};
  }
}

// ─── Update Emergency Tracking in RTDB ──────────────────────────────────────
export async function updateEmergencyTracking(emergencyId, data) {
  try {
    await set(emergencyTrackingRef(emergencyId), {
      ...data,
      lastUpdated: Date.now(),
    });
  } catch (e) {
    console.warn('RTDB emergency tracking notice:', e.message);
  }
}
