import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import MapComponent from '../components/MapComponent';
import {
  AlertTriangle,
  Phone,
  User,
  Heart,
  Activity,
  Flame,
  Car,
  Brain,
  Baby,
  Stethoscope,
  MapPin,
  Clock,
  ArrowRight,
  Shield,
  Loader2,
  Zap,
  Navigation,
  Crosshair,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const EMERGENCY_TYPES = [
  { id: 'cardiac', label: 'Cardiac Arrest / Chest Pain', icon: Heart, color: 'text-emergency-400', severity: 'CRITICAL' },
  { id: 'trauma', label: 'Severe Trauma / Bleeding', icon: Activity, color: 'text-emergency-400', severity: 'CRITICAL' },
  { id: 'stroke', label: 'Stroke / Paralysis', icon: Brain, color: 'text-purple-400', severity: 'CRITICAL' },
  { id: 'accident', label: 'Road Traffic Accident', icon: Car, color: 'text-warning-400', severity: 'HIGH' },
  { id: 'fire', label: 'Burn / Fire Injury', icon: Flame, color: 'text-orange-400', severity: 'HIGH' },
  { id: 'maternity', label: 'Maternity / Childbirth', icon: Baby, color: 'text-pink-400', severity: 'HIGH' },
  { id: 'general', label: 'General Acute Emergency', icon: Stethoscope, color: 'text-medical-400', severity: 'MEDIUM' },
];

const DEFAULT_MAP_CENTER = { lat: 9.1726, lng: 77.8687 }; // Kovilpatti

export default function EmergencyRequest() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [locatingGPS, setLocatingGPS] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [ambulances, setAmbulances] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [createdEmergency, setCreatedEmergency] = useState(null);

  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    patientAge: 35,
    patientGender: 'male',
    emergencyType: 'cardiac',
    severity: 'CRITICAL',
    description: '',
    location: {
      lat: DEFAULT_MAP_CENTER.lat,
      lng: DEFAULT_MAP_CENTER.lng,
      address: 'Acquiring GPS coordinates...',
    },
  });

  // Acquire high accuracy GPS location
  const acquireLiveGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLocatingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setGpsAccuracy(Math.round(accuracy));
        setFormData((prev) => ({
          ...prev,
          location: {
            lat: latitude,
            lng: longitude,
            address: `GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)} (±${Math.round(accuracy)}m)`,
          },
        }));
        setLocatingGPS(false);
        toast.success(`📍 Live GPS Locked! Precision: ±${Math.round(accuracy)}m`);
      },
      (err) => {
        console.warn('GPS location request error:', err.message);
        setLocatingGPS(false);
        // Fallback to default
        setFormData((prev) => ({
          ...prev,
          location: {
            lat: DEFAULT_MAP_CENTER.lat,
            lng: DEFAULT_MAP_CENTER.lng,
            address: 'Main Bazaar, Kovilpatti (Map Pin)',
          },
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    acquireLiveGPS();

    async function loadData() {
      try {
        const [ambRes, hospRes] = await Promise.all([
          api.get('/dispatcher/ambulances'),
          api.get('/dispatcher/hospitals'),
        ]);
        setAmbulances(ambRes.data);
        setHospitals(hospRes.data);
      } catch (e) {
        console.warn('Could not load initial map data:', e.message);
      }
    }
    loadData();
  }, []);

  const handleMapClick = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setGpsAccuracy(null);
    setFormData((prev) => ({
      ...prev,
      location: {
        lat,
        lng,
        address: `Custom Pin GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      },
    }));
    toast.success('Emergency GPS location pinned on map');
  };

  const handleTypeSelect = (t) => {
    setFormData((prev) => ({
      ...prev,
      emergencyType: t.id,
      severity: t.severity,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.patientName || !formData.patientPhone) {
      toast.error('Please provide patient name and contact phone');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/emergency/create', formData);
      setCreatedEmergency(res.data);
      toast.success('🚨 SOS Dispatched! Dispatch command center alerted.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to trigger emergency SOS');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="text-center mb-8 animate-fade-in">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emergency-500/20 border border-emergency-500/30 text-emergency-400 text-xs font-semibold mb-2 animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Priority Emergency SOS Transmission</span>
        </div>
        <h1 className="text-4xl font-black text-white">Instant Ambulance SOS</h1>
        <p className="text-white/50 text-sm mt-1 max-w-lg mx-auto">
          High-accuracy device GPS tracking connecting you to the state emergency response network.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: SOS Form (6 cols) */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="glass-card p-6 sm:p-8 rounded-2xl border border-white/10 space-y-6 animate-slide-up"
          >
            {/* Step 1: Emergency Category Selection */}
            <div>
              <label className="text-xs uppercase tracking-wider text-white/50 font-bold mb-3 block">
                1. Select Emergency Type
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {EMERGENCY_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = formData.emergencyType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTypeSelect(t)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? 'border-emergency-500 bg-emergency-500/20 shadow-glow-red ring-1 ring-emergency-500'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${t.color} flex-shrink-0 mt-0.5`} />
                      <div>
                        <div className="text-white font-bold text-xs leading-tight">{t.label}</div>
                        <div className="text-[10px] text-white/40 mt-0.5">{t.severity}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Patient Information */}
            <div className="border-t border-white/10 pt-5">
              <label className="text-xs uppercase tracking-wider text-white/50 font-bold mb-3 block">
                2. Patient & Caller Details
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/60 mb-1 block">Patient Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Patient or Caller Name"
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1 block">Contact Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98421 00000"
                    value={formData.patientPhone}
                    onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1 block">Patient Age (Approx)</label>
                  <input
                    type="number"
                    min="1"
                    max="110"
                    value={formData.patientAge}
                    onChange={(e) => setFormData({ ...formData, patientAge: Number(e.target.value) })}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1 block">Gender</label>
                  <select
                    value={formData.patientGender}
                    onChange={(e) => setFormData({ ...formData, patientGender: e.target.value })}
                    className="select-field text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Step 3: High-Accuracy GPS Acquisition */}
            <div className="border-t border-white/10 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs uppercase tracking-wider text-white/50 font-bold block">
                  3. Live GPS Location Coordinates
                </label>
                <button
                  type="button"
                  onClick={acquireLiveGPS}
                  disabled={locatingGPS}
                  className="btn-ghost py-1 px-3 text-[11px] text-medical-400 hover:text-medical-300 flex items-center gap-1.5 border border-medical-500/30 rounded-lg"
                >
                  <Crosshair className={`w-3.5 h-3.5 ${locatingGPS ? 'animate-spin' : ''}`} />
                  {locatingGPS ? 'Locating GPS...' : '📍 Refresh Live GPS'}
                </button>
              </div>

              {/* Exact Coordinate Display Card */}
              <div className="p-3.5 bg-dark-800/90 rounded-xl border border-medical-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-medical-400 animate-pulse" />
                    Exact GPS Coordinates:
                  </span>
                  <span className="font-mono text-medical-300 font-bold">
                    {formData.location.lat.toFixed(5)}° N, {formData.location.lng.toFixed(5)}° E
                  </span>
                </div>

                {gpsAccuracy && (
                  <div className="text-[11px] text-success-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" />
                    High-accuracy satellite GPS fix: accuracy ±{gpsAccuracy} meters
                  </div>
                )}

                <div className="pt-2 border-t border-white/5">
                  <input
                    type="text"
                    value={formData.location.address}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        location: { ...formData.location, address: e.target.value },
                      })
                    }
                    className="input-field text-xs"
                    placeholder="Enter landmark or street name for driver notes"
                  />
                </div>
              </div>
            </div>

            {/* Submit SOS Button */}
            <div className="pt-3 border-t border-white/10">
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-emergency py-4 text-base font-black justify-center shadow-glow-red tracking-wider uppercase flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Transmitting GPS & Dispatching SOS...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5" /> Request Emergency Ambulance Now
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Interactive Map & Nearest Units (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="glass-card rounded-2xl overflow-hidden border border-white/10 h-[480px] flex flex-col animate-slide-in-right">
            <div className="p-3 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-white/70">
                <MapPin className="w-4 h-4 text-emergency-400" />
                <span>Live GPS Map Pin (Click anywhere to adjust)</span>
              </div>
              <span className="text-[10px] text-white/40 font-mono">
                {formData.location.lat.toFixed(4)}, {formData.location.lng.toFixed(4)}
              </span>
            </div>

            <div className="flex-1 w-full h-full">
              <MapComponent
                center={formData.location}
                zoom={14}
                ambulances={ambulances.map((a) => ({
                  id: a.ambulanceId,
                  name: a.name,
                  status: a.status.toLowerCase(),
                  lat: a.currentLocation?.lat || 9.1726,
                  lng: a.currentLocation?.lng || 77.8687,
                }))}
                hospitals={hospitals.map((h) => ({
                  id: h.hospitalId,
                  name: h.name,
                  lat: h.location.lat,
                  lng: h.location.lng,
                  availableBeds: h.availableBeds,
                  totalBeds: h.totalBeds,
                  address: h.address,
                }))}
                emergencyLocation={formData.location}
                onMapClick={handleMapClick}
                height="100%"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {createdEmergency && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-card p-6 sm:p-8 rounded-2xl border border-emergency-500/50 space-y-5 shadow-2xl text-center animate-fade-in relative overflow-hidden">
            <div className="w-16 h-16 bg-emergency-500/20 text-emergency-400 rounded-2xl flex items-center justify-center mx-auto border border-emergency-500/40">
              <Zap className="w-8 h-8 animate-pulse" />
            </div>

            <span className="text-[10px] px-3 py-1 bg-emergency-500/20 text-emergency-400 rounded-full font-bold uppercase border border-emergency-500/30">
              EMERGENCY SOS LOGGED: {createdEmergency.emergency.emergencyId}
            </span>

            <h3 className="text-2xl font-black text-white">Emergency Assistance Initiated</h3>

            <p className="text-white/60 text-xs leading-relaxed">
              The central dispatch center has received your request with satellite GPS coordinates ({createdEmergency.emergency.location?.lat?.toFixed(4)}, {createdEmergency.emergency.location?.lng?.toFixed(4)}).
            </p>

            <div className="p-4 bg-dark-800/80 rounded-xl text-left text-xs space-y-2 border border-white/10">
              <div className="flex justify-between">
                <span className="text-white/40">Assigned Destination:</span>
                <span className="text-medical-400 font-bold">{createdEmergency.recommendedHospital?.name || 'Govt District GH'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/40">Estimated Arrival:</span>
                <span className="text-emergency-400 font-bold">~{createdEmergency.ambulanceEtaMinutes || 5} Minutes</span>
              </div>
            </div>

            <button
              onClick={() => navigate(`/track/${createdEmergency.emergency.emergencyId}`)}
              className="w-full btn-emergency py-3.5 text-sm font-black justify-center flex items-center gap-2"
            >
              Open Live GPS Tracking Map <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
