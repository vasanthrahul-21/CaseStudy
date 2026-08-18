import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useSocket } from '../hooks/useSocket';
import MapComponent from '../components/MapComponent';
import {
  Navigation,
  Clock,
  Ambulance,
  Hospital,
  MapPin,
  Phone,
  Activity,
  ArrowLeft,
  Wifi,
  Zap,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export default function LiveTracking() {
  const { emergencyId } = useParams();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket(`emergency:${emergencyId}`);

  const [emergency, setEmergency] = useState(null);
  const [ambulance, setAmbulance] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [ambulancePos, setAmbulancePos] = useState(null);
  const [eta, setEta] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const res = await api.get(`/emergency/${emergencyId}/track`);
      setEmergency(res.data.emergency);
      setAmbulance(res.data.ambulance);
      setHospital(res.data.hospital);
      setDistanceKm(res.data.distanceKm);
      setEta(res.data.etaMinutes);

      if (res.data.ambulance?.currentLocation) {
        setAmbulancePos(res.data.ambulance.currentLocation);
      }
    } catch (err) {
      console.warn('Could not load tracking data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [emergencyId]);

  // Elapsed timer
  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Socket real-time location and status listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('tracking:location', ({ currentLocation, speed }) => {
      setAmbulancePos(currentLocation);
    });

    socket.on('emergency:status:update', (updatedEmg) => {
      setEmergency(updatedEmg);
    });

    return () => {
      socket.off('tracking:location');
      socket.off('emergency:status:update');
    };
  }, [socket]);

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emergency-400 animate-spin" />
      </div>
    );
  }

  const mapCenter = ambulancePos || emergency?.location || { lat: 9.1726, lng: 77.8687 };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen pt-16 flex flex-col">
      {/* Top Header Bar */}
      <div className="bg-dark-800/90 backdrop-blur-xl border-b border-white/10 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="btn-ghost py-2 text-xs flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success-400 animate-pulse" />
            <span className="text-success-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
              Real-time Live GPS Stream Active
            </span>
          </div>

          <div className="flex items-center gap-2 text-white/40 text-xs">
            <Wifi className={`w-3.5 h-3.5 ${isConnected ? 'text-success-400' : 'text-white/30'}`} />
            <span className="hidden sm:inline font-mono">{isConnected ? 'Socket Connected' : 'Connecting...'}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left / Center: Interactive Live Map */}
        <div className="flex-1 relative min-h-[50vh] lg:min-h-0">
          <MapComponent
            center={mapCenter}
            zoom={14}
            ambulances={
              ambulancePos
                ? [
                    {
                      id: ambulance?.ambulanceId || 'amb-kvp-001',
                      name: ambulance?.name || '108 Ambulance',
                      status: emergency?.status?.toLowerCase() || 'dispatched',
                      lat: ambulancePos.lat,
                      lng: ambulancePos.lng,
                    },
                  ]
                : []
            }
            hospitals={
              hospital
                ? [
                    {
                      id: hospital.hospitalId,
                      name: hospital.name,
                      lat: hospital.location.lat,
                      lng: hospital.location.lng,
                      address: hospital.address,
                    },
                  ]
                : []
            }
            emergencyLocation={emergency?.location}
            activeAmbulanceId={ambulance?.ambulanceId}
            showDirections={!!ambulancePos && !!emergency?.location}
            origin={ambulancePos}
            destination={emergency?.location}
            height="100%"
          />

          {/* Floating Status Pill over Map */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
            <div className="glass-card px-6 py-2.5 flex items-center gap-3 border-warning-500/30 shadow-card">
              <Ambulance className="w-5 h-5 text-warning-400 animate-bounce-slow" />
              <span className="text-white font-bold text-xs uppercase tracking-wider">
                {emergency?.status?.replace(/_/g, ' ') || 'DISPATCHING...'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Tracking Status & Telemetry Panel (380px) */}
        <div className="w-full lg:w-96 bg-dark-900/95 border-t lg:border-t-0 lg:border-l border-white/10 overflow-y-auto">
          <div className="p-6 space-y-5">
            {/* ETA Countdown Card */}
            <div className="glass-card p-5 border-emergency-500/30 text-center bg-emergency-500/5">
              <div className="text-white/40 text-xs uppercase tracking-wider font-semibold mb-1">Estimated Arrival (ETA)</div>
              <div className="text-5xl font-black text-emergency-400 mb-1">
                {eta !== null ? `${eta}` : '—'}
                <span className="text-xl text-white/40 font-normal ml-1">min</span>
              </div>
              <div className="text-white/40 text-xs">Elapsed time: {formatTime(elapsed)}</div>
            </div>

            {/* Ambulance Unit Card */}
            {ambulance && (
              <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-warning-400 uppercase tracking-wider">
                  <Ambulance className="w-4 h-4" /> Dispatched Ambulance
                </div>
                <div className="text-sm font-bold text-white">{ambulance.name}</div>
                <div className="text-xs text-white/60">Vehicle Number: <strong className="text-white">{ambulance.vehicleNumber}</strong></div>
                <div className="text-xs text-white/60">Driver: <strong className="text-white">{ambulance.driverName}</strong></div>
                <div className="text-xs text-medical-400 flex items-center gap-1.5 pt-1">
                  <Phone className="w-3.5 h-3.5" />
                  <a href={`tel:${ambulance.driverPhone}`} className="hover:underline">{ambulance.driverPhone}</a>
                </div>
              </div>
            )}

            {/* Destination Hospital Card */}
            {hospital && (
              <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-medical-400 uppercase tracking-wider">
                  <Hospital className="w-4 h-4" /> Destination Hospital
                </div>
                <div className="text-sm font-bold text-white">{hospital.name}</div>
                <div className="text-xs text-white/50">{hospital.address}</div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="badge-available">🛏 {hospital.availableBeds} beds available</span>
                </div>
              </div>
            )}

            {/* Emergency Timeline */}
            <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-3">
              <div className="text-xs font-bold text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-medical-400" /> Event Timeline
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                {(emergency?.timeline || []).map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-white/70 border-b border-white/5 pb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-white">{step.status.replace(/_/g, ' ')}</div>
                      <div className="text-white/40 text-[10px]">{step.note}</div>
                      <div className="text-white/30 text-[9px]">{new Date(step.at).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
