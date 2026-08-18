import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useSocket } from '../hooks/useSocket';
import MapComponent from '../components/MapComponent';
import {
  Radio,
  Ambulance,
  Hospital,
  Activity,
  Zap,
  MapPin,
  Clock,
  Phone,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  Shield,
  Loader2,
  Sliders,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function DispatcherDashboard() {
  const { socket } = useSocket();

  const [emergencies, setEmergencies] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  // Manual selection states
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('');
  const [manualOverrideMode, setManualOverrideMode] = useState(false);

  const loadData = async () => {
    try {
      const [emgRes, ambRes, hospRes] = await Promise.all([
        api.get('/dispatcher/emergencies'),
        api.get('/dispatcher/ambulances'),
        api.get('/dispatcher/hospitals'),
      ]);
      setEmergencies(emgRes.data);
      setAmbulances(ambRes.data);
      setHospitals(hospRes.data);

      if (selectedEmergency) {
        const fresh = emgRes.data.find((e) => e.emergencyId === selectedEmergency.emergencyId);
        if (fresh) setSelectedEmergency(fresh);
      }
    } catch (err) {
      console.warn('Error loading dispatcher data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Real-time socket events
  useEffect(() => {
    if (!socket) return;

    socket.on('dispatcher:emergency:new', ({ emergency }) => {
      toast.custom((t) => (
        <div className="bg-emergency-600 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3 border border-white/20">
          <AlertTriangle className="w-6 h-6 animate-pulse text-warning-300" />
          <div>
            <div className="font-bold text-sm">🚨 NEW EMERGENCY SOS SUBMITTED</div>
            <div className="text-xs text-white/80">
              {emergency.patientName} • {emergency.emergencyType?.toUpperCase()} ({emergency.location?.address})
            </div>
          </div>
        </div>
      ));
      loadData();
    });

    socket.on('dispatcher:emergency:update', () => {
      loadData();
    });

    socket.on('ambulance:status:changed', () => {
      loadData();
    });

    socket.on('ambulance:location:changed', ({ ambulanceId, currentLocation, speed, heading }) => {
      setAmbulances((prev) =>
        prev.map((amb) =>
          amb.ambulanceId === ambulanceId
            ? { ...amb, currentLocation, speed, heading, lastUpdated: new Date() }
            : amb
        )
      );
    });

    return () => {
      socket.off('dispatcher:emergency:new');
      socket.off('dispatcher:emergency:update');
      socket.off('ambulance:status:changed');
      socket.off('ambulance:location:changed');
    };
  }, [socket]);

  // When emergency selected, fetch recommendation
  const handleSelectEmergency = async (emg) => {
    setSelectedEmergency(emg);
    try {
      const res = await api.post('/dispatcher/recommend', { emergencyId: emg.emergencyId });
      setRecommendation(res.data);
      if (res.data.recommendedAmbulance) {
        setSelectedAmbulanceId(res.data.recommendedAmbulance.ambulanceId);
      }
      if (res.data.recommendedHospital) {
        setSelectedHospitalId(res.data.recommendedHospital.hospitalId);
      }
    } catch (err) {
      console.warn('Could not load recommendation:', err.message);
    }
  };

  // Dispatch selected or recommended ambulance
  const handleDispatch = async (emgId, ambId, hospId) => {
    const targetAmbId = ambId || selectedAmbulanceId || ambulances.find((a) => a.online)?.ambulanceId;
    const targetHospId = hospId || selectedHospitalId || hospitals[0]?.hospitalId;

    if (!targetAmbId) {
      toast.error('Please select an ambulance to dispatch');
      return;
    }

    setDispatching(true);
    try {
      const res = await api.post('/dispatcher/assign', {
        emergencyId: emgId,
        ambulanceId: targetAmbId,
        hospitalId: targetHospId,
        overrideReason: manualOverrideMode ? 'Manual Dispatcher Selection' : 'Algorithmic Recommendation',
      });
      toast.success(res.data.message || 'Ambulance dispatched successfully!');
      loadData();
      if (selectedEmergency?.emergencyId === emgId) {
        setSelectedEmergency(null);
        setRecommendation(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Dispatch failed');
    } finally {
      setDispatching(false);
    }
  };

  const filteredEmergencies = emergencies.filter((e) => {
    if (statusFilter === 'pending') return e.status === 'PENDING';
    if (statusFilter === 'active') return ['DISPATCHED', 'EN_ROUTE_TO_PATIENT', 'ARRIVED_AT_PATIENT', 'PATIENT_PICKED_UP', 'EN_ROUTE_TO_HOSPITAL'].includes(e.status);
    if (statusFilter === 'hospital') return ['ARRIVED_AT_HOSPITAL', 'UNDER_TREATMENT', 'ADMITTED_ICU', 'ADMITTED_GENERAL_WARD'].includes(e.status);
    if (statusFilter === 'closed') return ['DISCHARGED', 'COMPLETED', 'CANCELLED'].includes(e.status);
    return true;
  });

  const availableAmbulanceCount = ambulances.filter((a) => a.status === 'AVAILABLE' && a.online).length;
  const pendingEmergenciesCount = emergencies.filter((e) => e.status === 'PENDING').length;

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-warning-500/20 border border-warning-500/30 text-warning-400 text-xs font-semibold mb-2">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Emergency Operations Center (EOC) Command</span>
          </div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            Central Dispatcher Dashboard
          </h1>
          <p className="text-white/40 text-sm mt-0.5">
            Monitor incoming calls, dispatch database ambulances & drivers, and coordinate hospital handovers.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="btn-ghost py-2 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
        </div>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-slide-up">
        <div className="glass-card p-4 rounded-xl border border-emergency-500/30 bg-emergency-500/5">
          <div className="text-xs font-semibold text-emergency-400 uppercase">Pending SOS</div>
          <div className="text-2xl font-black text-white mt-1">{pendingEmergenciesCount}</div>
          <div className="text-white/40 text-[11px]">Require dispatch</div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-success-500/30 bg-success-500/5">
          <div className="text-xs font-semibold text-success-400 uppercase">Available Ambulances</div>
          <div className="text-2xl font-black text-white mt-1">
            {availableAmbulanceCount} <span className="text-xs text-white/40 font-normal">/ {ambulances.length}</span>
          </div>
          <div className="text-white/40 text-[11px]">Ready for dispatch</div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-medical-500/30 bg-medical-500/5">
          <div className="text-xs font-semibold text-medical-400 uppercase">Available Beds</div>
          <div className="text-2xl font-black text-white mt-1">
            {hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0)}
          </div>
          <div className="text-white/40 text-[11px]">Across {hospitals.length} hospitals</div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-purple-500/30 bg-purple-500/5">
          <div className="text-xs font-semibold text-purple-400 uppercase">Total Cases Today</div>
          <div className="text-2xl font-black text-white mt-1">{emergencies.length}</div>
          <div className="text-white/40 text-[11px]">Handled by network</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Emergency Queue (5 cols) */}
        <div className="lg:col-span-5 space-y-4 animate-slide-up">
          {/* Status Filters */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: `Pending (${pendingEmergenciesCount})` },
              { id: 'active', label: 'En Route' },
              { id: 'hospital', label: 'At Hospital' },
              { id: 'closed', label: 'Completed' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                  statusFilter === f.id
                    ? 'bg-medical-500 text-white shadow-glow-blue'
                    : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Emergency Cards List */}
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {filteredEmergencies.length === 0 ? (
              <div className="glass-card p-8 text-center border-white/10 rounded-2xl">
                <CheckCircle2 className="w-8 h-8 text-success-400 mx-auto mb-2" />
                <p className="text-white/40 text-xs">No emergencies matching filter.</p>
              </div>
            ) : (
              filteredEmergencies.map((emg) => {
                const isSelected = selectedEmergency?.emergencyId === emg.emergencyId;
                const isPending = emg.status === 'PENDING';
                return (
                  <div
                    key={emg.emergencyId}
                    onClick={() => handleSelectEmergency(emg)}
                    className={`glass-card p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-medical-500 bg-medical-500/10 shadow-card'
                        : isPending
                        ? 'border-emergency-500/40 bg-emergency-500/5 hover:border-emergency-500'
                        : 'border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-white font-bold text-sm">{emg.patientName}</span>
                          <span className="badge-critical text-[10px] uppercase">{emg.emergencyType}</span>
                        </div>
                        <div className="text-white/40 text-xs mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-emergency-400" />
                          <span className="truncate max-w-[200px]">{emg.location?.address}</span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                          isPending
                            ? 'bg-emergency-500/20 text-emergency-400 border-emergency-500/40 animate-pulse'
                            : 'bg-medical-500/20 text-medical-400 border-medical-500/30'
                        }`}
                      >
                        {emg.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Quick Info */}
                    <div className="text-[11px] text-white/50 flex items-center justify-between pt-2 border-t border-white/5">
                      <span>ID: <strong className="text-white font-mono">{emg.emergencyId}</strong></span>
                      <span>Severity: <strong className="text-warning-400">{emg.severity}</strong></span>
                      <span>{new Date(emg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    {/* Quick Dispatch Nearest Button if Pending */}
                    {isPending && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectEmergency(emg);
                        }}
                        className="mt-3 w-full btn-emergency py-1.5 text-xs font-bold justify-center"
                      >
                        <Zap className="w-3.5 h-3.5" /> Select for Dispatch & Route
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Dispatch Assignment Panel (Shows when emergency is selected) */}
          {selectedEmergency && selectedEmergency.status === 'PENDING' && (
            <div className="glass-card p-5 rounded-2xl border border-warning-500/40 bg-warning-500/5 space-y-4 animate-fade-in shadow-card">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-warning-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Dispatch Console ({selectedEmergency.emergencyId})
                </div>
                <button
                  type="button"
                  onClick={() => setManualOverrideMode(!manualOverrideMode)}
                  className="text-[11px] text-medical-400 hover:underline flex items-center gap-1"
                >
                  <Sliders className="w-3 h-3" />
                  {manualOverrideMode ? 'Use AI Recommendation' : 'Manual Database Selection'}
                </button>
              </div>

              {!manualOverrideMode ? (
                /* AI Recommendation Mode */
                <div className="space-y-2.5">
                  <div className="p-3 bg-dark-800/90 rounded-xl space-y-1 text-xs border border-white/10">
                    <div className="text-white/40 text-[10px] uppercase font-bold">Nearest Ambulance (Haversine Formula)</div>
                    <div className="text-white font-bold text-sm flex items-center justify-between">
                      <span>{recommendation?.recommendedAmbulance?.name || ambulances.find(a => a.online)?.name || 'Nearest 108 Unit'}</span>
                      <span className="text-medical-400 font-mono">
                        {recommendation?.ambulanceDistanceKm || 1.8} km • ~{recommendation?.ambulanceEtaMinutes || 4}m ETA
                      </span>
                    </div>
                    <div className="text-white/40 text-[11px]">
                      Driver: <strong className="text-white">{recommendation?.recommendedAmbulance?.driverName || 'Kovilpatti Driver'}</strong> ({recommendation?.recommendedAmbulance?.ambulanceId || 'amb-kvp-001'})
                    </div>
                  </div>

                  <div className="p-3 bg-dark-800/90 rounded-xl space-y-1 text-xs border border-white/10">
                    <div className="text-white/40 text-[10px] uppercase font-bold">Recommended Hospital (Bed & Specialty Match)</div>
                    <div className="text-white font-bold text-sm flex items-center justify-between">
                      <span>{recommendation?.recommendedHospital?.name || hospitals[0]?.name}</span>
                      <span className="text-success-400 font-mono">
                        {recommendation?.recommendedHospital?.availableBeds || hospitals[0]?.availableBeds || 80} Beds Free
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleDispatch(
                        selectedEmergency.emergencyId,
                        recommendation?.recommendedAmbulance?.ambulanceId,
                        recommendation?.recommendedHospital?.hospitalId
                      )
                    }
                    disabled={dispatching}
                    className="w-full btn-success py-2.5 text-xs font-bold justify-center"
                  >
                    {dispatching ? 'Assigning...' : 'Confirm AI Recommendation & Dispatch'}
                  </button>
                </div>
              ) : (
                /* Manual Database Selection Mode */
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-white/60 mb-1 block">
                      Select Ambulance / Driver from Database ({ambulances.length} Units):
                    </label>
                    <select
                      value={selectedAmbulanceId}
                      onChange={(e) => setSelectedAmbulanceId(e.target.value)}
                      className="select-field text-xs"
                    >
                      {ambulances.map((a) => (
                        <option key={a.ambulanceId} value={a.ambulanceId} className="bg-dark-900 text-white">
                          {a.name} ({a.vehicleNumber}) — Driver: {a.driverName || 'Unassigned'} [{a.online ? '🟢 ONLINE' : '⚪ OFFLINE'} - {a.status}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-white/60 mb-1 block">
                      Select Destination Hospital ({hospitals.length} Hospitals):
                    </label>
                    <select
                      value={selectedHospitalId}
                      onChange={(e) => setSelectedHospitalId(e.target.value)}
                      className="select-field text-xs"
                    >
                      {hospitals.map((h) => (
                        <option key={h.hospitalId} value={h.hospitalId} className="bg-dark-900 text-white">
                          {h.name} — {h.address} ({h.availableBeds} beds free)
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() =>
                      handleDispatch(
                        selectedEmergency.emergencyId,
                        selectedAmbulanceId,
                        selectedHospitalId
                      )
                    }
                    disabled={dispatching}
                    className="w-full btn-emergency py-2.5 text-xs font-bold justify-center"
                  >
                    {dispatching ? 'Dispatching...' : 'Dispatch Selected Ambulance to Driver'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Live Fleet & Incident Map (7 cols) */}
        <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden border border-white/10 h-[640px] flex flex-col">
          <div className="p-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/70">
              <Activity className="w-4 h-4 text-success-400 animate-pulse" />
              <span>Live Emergency Fleet Operations Map</span>
            </div>
            <span className="text-[11px] text-white/40">
              {ambulances.filter((a) => a.online).length} online • {hospitals.length} hospitals
            </span>
          </div>

          <div className="flex-1 w-full h-full">
            <MapComponent
              center={{ lat: 9.1726, lng: 77.8687 }}
              zoom={13}
              ambulances={ambulances.map((a) => ({
                id: a.ambulanceId,
                name: a.name,
                status: a.status.toLowerCase(),
                lat: a.currentLocation.lat,
                lng: a.currentLocation.lng,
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
              emergencyLocation={selectedEmergency?.location}
              height="100%"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
