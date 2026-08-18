import { set, ref } from 'firebase/database';
import { rtdb } from '../firebase/config';
import { updateDoc, serverTimestamp } from 'firebase/firestore';
import { ambulanceDoc } from '../firebase/collections';

// Interpolates between two coordinates over steps
function interpolate(start, end, fraction) {
  return {
    lat: start.lat + (end.lat - start.lat) * fraction,
    lng: start.lng + (end.lng - start.lng) * fraction,
  };
}

function calcHeading(from, to) {
  const dLng = to.lng - from.lng;
  const dLat = to.lat - from.lat;
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}

// Simulates ambulance moving from origin to destination
export function simulateAmbulanceMovement(ambulanceId, origin, destination, onStep, onComplete) {
  const STEPS = 60; // ~2 min journey at 2s interval
  const INTERVAL_MS = 2000;
  let currentStep = 0;

  // Generate a slightly curved path (via midpoint offset)
  const midLat = (origin.lat + destination.lat) / 2 + (Math.random() - 0.5) * 0.01;
  const midLng = (origin.lng + destination.lng) / 2 + (Math.random() - 0.5) * 0.01;

  const waypoints = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    // Quadratic bezier
    const lat =
      (1 - t) ** 2 * origin.lat +
      2 * (1 - t) * t * midLat +
      t ** 2 * destination.lat;
    const lng =
      (1 - t) ** 2 * origin.lng +
      2 * (1 - t) * t * midLng +
      t ** 2 * destination.lng;
    waypoints.push({ lat, lng });
  }

  const interval = setInterval(async () => {
    if (currentStep >= STEPS) {
      clearInterval(interval);
      // Mark ambulance arrived
      try {
        await set(ref(rtdb, `ambulances/${ambulanceId}/position`), {
          lat: destination.lat,
          lng: destination.lng,
          heading: 0,
          speed: 0,
          timestamp: Date.now(),
          arrived: true,
        });
        await updateDoc(ambulanceDoc(ambulanceId), {
          status: 'available',
          lat: destination.lat,
          lng: destination.lng,
          currentEmergencyId: null,
          updatedAt: serverTimestamp(),
        });
      } catch (e) {
        console.error('Error updating final position:', e);
      }
      if (onComplete) onComplete();
      return;
    }

    const pos = waypoints[currentStep];
    const nextPos = waypoints[Math.min(currentStep + 1, STEPS)];
    const heading = calcHeading(pos, nextPos);
    const speed = 40 + Math.random() * 40; // 40–80 km/h

    try {
      await set(ref(rtdb, `ambulances/${ambulanceId}/position`), {
        lat: pos.lat,
        lng: pos.lng,
        heading,
        speed,
        timestamp: Date.now(),
      });
    } catch (e) {
      console.error('GPS update error:', e);
    }

    if (onStep) onStep(pos, currentStep, STEPS);
    currentStep++;
  }, INTERVAL_MS);

  return () => clearInterval(interval);
}

// Seed initial positions for all demo ambulances
export async function seedAmbulancePositions(ambulances) {
  const promises = ambulances.map((amb) =>
    set(ref(rtdb, `ambulances/${amb.id}/position`), {
      lat: amb.lat,
      lng: amb.lng,
      heading: Math.random() * 360,
      speed: 0,
      timestamp: Date.now(),
    })
  );
  await Promise.all(promises);
}
