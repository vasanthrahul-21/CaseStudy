import { Ambulance } from '../models/Ambulance.js';
import { Hospital } from '../models/Hospital.js';

/**
 * Calculate Great-Circle distance between two coordinates in kilometers using Haversine formula
 */
export const calculateHaversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

/**
 * Estimate response time in minutes based on distance and average urban/suburban speed
 * Average speed ~40 km/h with traffic factor
 */
export const estimateEtaMinutes = (distanceKm) => {
  const avgSpeedKmh = 38;
  const minutes = (distanceKm / avgSpeedKmh) * 60;
  return Math.max(2, Math.round(minutes)); // Minimum 2 minutes
};

/**
 * Recommend the best available ambulance from MongoDB database for an emergency
 */
export const recommendAmbulance = async (emergencyLocation, requiredType = null) => {
  let query = {
    status: 'AVAILABLE',
    online: true,
  };

  if (requiredType) {
    query.type = requiredType;
  }

  // 1. Try finding online & available ambulances of required type
  let availableAmbulances = await Ambulance.find(query);

  // 2. If none, find ANY online & available ambulance
  if (availableAmbulances.length === 0) {
    availableAmbulances = await Ambulance.find({ status: 'AVAILABLE', online: true });
  }

  // 3. If none are online, query ALL ambulances in MongoDB database
  if (availableAmbulances.length === 0) {
    availableAmbulances = await Ambulance.find({});
  }

  if (availableAmbulances.length === 0) {
    return null;
  }

  const scoredAmbulances = availableAmbulances.map((amb) => {
    const ambLat = amb.currentLocation?.lat || 9.1726;
    const ambLng = amb.currentLocation?.lng || 77.8687;

    const distanceKm = calculateHaversineDistance(
      emergencyLocation.lat,
      emergencyLocation.lng,
      ambLat,
      ambLng
    );
    const etaMinutes = estimateEtaMinutes(distanceKm);

    return {
      ambulance: amb,
      distanceKm,
      etaMinutes,
    };
  });

  // Sort by shortest Haversine distance / ETA
  scoredAmbulances.sort((a, b) => a.distanceKm - b.distanceKm);

  return scoredAmbulances[0];
};

/**
 * Recommend the best hospital from MongoDB database based on specialty, bed/ICU availability, and distance
 */
export const recommendHospital = async (emergencyLocation, emergencyType = 'general', severity = 'CRITICAL') => {
  let hospitals = await Hospital.find({ emergencyAvailable: true });

  if (hospitals.length === 0) {
    hospitals = await Hospital.find({});
  }

  if (hospitals.length === 0) {
    return null;
  }

  const scoredHospitals = hospitals.map((hosp) => {
    const hospLat = hosp.location?.lat || 9.1726;
    const hospLng = hosp.location?.lng || 77.8687;

    const distanceKm = calculateHaversineDistance(
      emergencyLocation.lat,
      emergencyLocation.lng,
      hospLat,
      hospLng
    );
    const etaMinutes = estimateEtaMinutes(distanceKm);

    // Scoring weights
    let score = 100 - distanceKm * 2; // closer is better

    // Bed capacity score
    if (hosp.availableBeds > 0) {
      score += (hosp.availableBeds / (hosp.totalBeds || 50)) * 20;
    } else {
      score -= 50; // penalty for zero general beds
    }

    // ICU capacity score for critical emergencies
    if (severity === 'CRITICAL' || emergencyType === 'cardiac' || emergencyType === 'stroke' || emergencyType === 'trauma') {
      if (hosp.icu?.available > 0) {
        score += (hosp.icu.available / (hosp.icu.total || 10)) * 30;
      } else {
        score -= 60; // severe penalty for no ICU in critical case
      }
    }

    // Specialty matching bonus
    if (hosp.specialties?.includes(emergencyType)) {
      score += 25;
    }

    if (hosp.traumaCenter && (emergencyType === 'trauma' || emergencyType === 'accident')) {
      score += 25;
    }

    return {
      hospital: hosp,
      distanceKm,
      etaMinutes,
      score: Math.round(score),
    };
  });

  // Sort by highest score
  scoredHospitals.sort((a, b) => b.score - a.score);

  return scoredHospitals[0];
};
