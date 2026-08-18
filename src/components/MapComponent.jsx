import { useEffect, useRef, useState, useCallback } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
  DirectionsRenderer,
  Circle,
} from '@react-google-maps/api';
import { Loader2 } from 'lucide-react';

const LIBRARIES = ['places', 'geometry'];

const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#0f1629' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f1629' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a0aec0' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#cbd5e0' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#718096' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#152754' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#4a5568' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c2847' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#243057' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#718096' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#243057' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1c2847' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#a0aec0' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#152754' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#718096' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a0e1a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4a5568' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#0a0e1a' }] },
];

const DEFAULT_CENTER = { lat: 9.1726, lng: 77.8687 }; // Kovilpatti Town (Tamil Nadu)

export default function MapComponent({
  center = DEFAULT_CENTER,
  zoom = 13,
  ambulances = [],
  hospitals = [],
  emergencyLocation = null,
  activeAmbulanceId = null,
  showDirections = false,
  origin = null,
  destination = null,
  height = '100%',
  onMapClick = null,
}) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries: LIBRARIES,
  });

  const mapRef = useRef(null);
  const [directions, setDirections] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);

  // Fetch directions route if active
  useEffect(() => {
    if (!isLoaded || !showDirections || !origin || !destination) return;

    if (window.google?.maps?.DirectionsService) {
      const directionsService = new window.google.maps.DirectionsService();
      directionsService.route(
        {
          origin: new window.google.maps.LatLng(origin.lat, origin.lng),
          destination: new window.google.maps.LatLng(destination.lat, destination.lng),
          travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
          if (status === 'OK') setDirections(result);
        }
      );
    }
  }, [isLoaded, showDirections, origin, destination]);

  const onLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  // Custom SVG marker icons
  const getAmbulanceIcon = useCallback((status = 'available', isActive = false) => ({
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="22" fill="${
          isActive ? '#f83447' : status === 'available' ? '#22c55e' : status === 'dispatched' ? '#eab308' : '#4a5568'
        }" opacity="0.2"/>
        <circle cx="24" cy="24" r="16" fill="${
          isActive ? '#f83447' : status === 'available' ? '#16a34a' : status === 'dispatched' ? '#ca8a04' : '#374151'
        }"/>
        <text x="24" y="30" text-anchor="middle" font-size="18" fill="white">🚑</text>
      </svg>
    `)}`,
    scaledSize: { width: 48, height: 48 },
    anchor: { x: 24, y: 24 },
  }), []);

  const getHospitalIcon = useCallback(() => ({
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="20" fill="#1b3e8b" opacity="0.3"/>
        <circle cx="22" cy="22" r="15" fill="#1b3e8b"/>
        <text x="22" y="28" text-anchor="middle" font-size="18" fill="white">🏥</text>
      </svg>
    `)}`,
    scaledSize: { width: 44, height: 44 },
    anchor: { x: 22, y: 22 },
  }), []);

  const getEmergencyIcon = useCallback(() => ({
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52">
        <path d="M22 0 C10 0 0 10 0 22 C0 38 22 52 22 52 C22 52 44 38 44 22 C44 10 34 0 22 0Z" fill="#f83447"/>
        <circle cx="22" cy="22" r="12" fill="white" opacity="0.2"/>
        <text x="22" y="28" text-anchor="middle" font-size="18" fill="white">📍</text>
      </svg>
    `)}`,
    scaledSize: { width: 44, height: 52 },
    anchor: { x: 22, y: 52 },
  }), []);

  if (loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-dark-800 rounded-xl">
        <div className="text-center p-6">
          <div className="text-emergency-400 text-4xl mb-3">⚠️</div>
          <p className="text-white/60 text-sm">Google Maps API key not set or load failed.</p>
          <p className="text-white/30 text-xs mt-1">{loadError.message}</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-dark-800 rounded-xl">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-medical-400 animate-spin" />
          <p className="text-white/50 text-sm">Loading map view...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full rounded-xl overflow-hidden relative">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={center}
        zoom={zoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={onMapClick}
        options={{
          styles: DARK_MAP_STYLE,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
        }}
      >
        {/* Ambulance markers */}
        {ambulances.map((amb) => {
          const pos = { lat: amb.lat, lng: amb.lng };
          return (
            <Marker
              key={amb.id}
              position={pos}
              icon={getAmbulanceIcon(amb.status, amb.id === activeAmbulanceId)}
              title={amb.name}
              onClick={() => setSelectedMarker({ type: 'ambulance', data: amb, pos })}
            />
          );
        })}

        {/* Hospital markers */}
        {hospitals.map((hosp) => (
          <Marker
            key={hosp.id}
            position={{ lat: hosp.lat, lng: hosp.lng }}
            icon={getHospitalIcon()}
            title={hosp.name}
            onClick={() =>
              setSelectedMarker({ type: 'hospital', data: hosp, pos: { lat: hosp.lat, lng: hosp.lng } })
            }
          />
        ))}

        {/* Emergency incident location */}
        {emergencyLocation && (
          <>
            <Marker
              position={emergencyLocation}
              icon={getEmergencyIcon()}
              title="Emergency Location"
            />
            <Circle
              center={emergencyLocation}
              radius={300}
              options={{
                fillColor: '#f83447',
                fillOpacity: 0.15,
                strokeColor: '#f83447',
                strokeOpacity: 0.5,
                strokeWeight: 2,
              }}
            />
          </>
        )}

        {/* Directions route */}
        {directions && (
          <DirectionsRenderer
            directions={directions}
            options={{
              suppressMarkers: true,
              polylineOptions: {
                strokeColor: '#368af8',
                strokeWeight: 5,
                strokeOpacity: 0.9,
              },
            }}
          />
        )}

        {/* Info Window */}
        {selectedMarker && (
          <InfoWindow
            position={selectedMarker.pos}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="bg-dark-800 text-white p-3 min-w-[160px] rounded-lg">
              {selectedMarker.type === 'ambulance' ? (
                <>
                  <p className="font-bold text-white text-sm">{selectedMarker.data.name}</p>
                  <div className="mt-1 text-xs text-green-400 font-bold uppercase">
                    ● {selectedMarker.data.status}
                  </div>
                </>
              ) : (
                <>
                  <p className="font-bold text-white text-sm">{selectedMarker.data.name}</p>
                  <p className="text-white/60 text-xs mt-1">{selectedMarker.data.address}</p>
                  {selectedMarker.data.availableBeds !== undefined && (
                    <p className="text-green-400 text-xs mt-1 font-bold">
                      🛏 {selectedMarker.data.availableBeds}/{selectedMarker.data.totalBeds} beds available
                    </p>
                  )}
                </>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}
