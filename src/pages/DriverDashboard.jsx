import { useEffect, useState, useRef } from 'react';
import api from '../api/axios';
import { useSocket } from '../hooks/useSocket';
import MapComponent from '../components/MapComponent';
import {
  Ambulance,
  Power,
  Navigation,
  Activity,
  Phone,
  MapPin,
  Hospital,
  CheckCircle2,
  Clock,
  Gauge,
  Signal,
  ArrowRight,
  Shield,
  Loader2,
  Zap,
  AlertTriangle,
  Radio,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function DriverDashboard() {
  const { socket, isConnected } = useSocket();

  const [ambulance, setAmbulance] = useState(null);
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [assignedHospital, setAssignedHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulatingGPS, setSimulatingGPS] = useState(false);
  const [livePos, setLivePos] = useState({ lat: 9.1726, lng: 77.8687 });
  const [incomingAlert, setIncomingAlert] = useState(null);

  const simIntervalRef = useRef(null);

  const loadData = async () => {
    try {
      const [ambRes, emgRes] = await Promise.all([
        api.get('/driver/my-ambulance'),
        api.get('/driver/assigned-emergency'),
      ]);
      setAmbulance(ambRes.data);
      if (ambRes.data?.currentLocation) {
        setLivePos(ambRes.data.currentLocation);
      }
      if (emgRes.data?.emergency) {
        setActiveEmergency(emgRes.data.emergency);
        setAssignedHospital(emgRes.data.hospital);
      } else {
        setActiveEmergency(null);
        setAssignedHospital(null);
      }
    } catch (err) {
      console.warn('Could not load driver data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto-refresh interval every 5s as fallback
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  // Listen to new emergency assignment via socket
  useEffect(() => {
    if (!socket) return;

    socket.on('driver:emergency:assigned', ({ ambulanceId, emergency }) => {
      if (ambulanceId === ambulance?.ambulanceId) {
        setIncomingAlert(emergency);
        setActiveEmergency(emergency);
        toast.custom((t) => (
          <div className="bg-emergency-600 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3 border border-white/20 animate-bounce">
            <AlertTriangle className="w-6 h-6 animate-pulse text-warning-300" />
            <div>
              <div className="font-black text-sm uppercase">🚨 DISPATCHER ASSIGNED EMERGENCY TO YOUR UNIT!</div>
              <div className="text-xs text-white/90 font-semibold">
                {emergency.patientName} • {emergency.emergencyType?.toUpperCase()} ({emergency.location?.address})
              </div>
            </div>
          </div>
        ));
        loadData();
      }
    });

    socket.on('emergency:status:update', (updatedEmg) => {
      if (updatedEmg.ambulanceId === ambulance?.ambulanceId) {
        setActiveEmergency(updatedEmg);
        loadData();
      }
    });

    socket.on('ambulance:status:changed', (updatedAmb) => {
      if (updatedAmb.ambulanceId === ambulance?.ambulanceId) {
        setAmbulance(updatedAmb);
      }
    });

    return () => {
      socket.off('driver:emergency:assigned');
      socket.off('emergency:status:update');
      socket.off('ambulance:status:changed');
    };
  }, [socket, ambulance]);

  // Toggle Online/Offline
  const handleToggleOnline = async () => {
    try {
      if (ambulance?.online) {
        await api.patch('/driver/offline');
        toast.success('You are now OFFLINE (Unavailable for emergencies)');
        stopSimulation();
      } else {
        await api.patch('/driver/online');
        toast.success('You are now ONLINE (Available for emergencies)');
      }
      loadData();
    } catch (err) {
      toast.error('Failed to change online status');
    }
  };

  // Start live GPS movement simulation
  const startSimulation = () => {
    if (simulatingGPS) return;
    setSimulatingGPS(true);

    const targetDestination = activeEmergency?.location || {
      lat: 9.1726 + (Math.random() - 0.5) * 0.03,
      lng: 77.8687 + (Math.random() - 0.5) * 0.03,
    };

    let step = 0;
    const totalSteps = 60;
    const startLat = livePos.lat;
    const startLng = livePos.lng;

    simIntervalRef.current = setInterval(async () => {
      step++;
      const progress = Math.min(1, step / totalSteps);
      const currentLat = startLat + (targetDestination.lat - startLat) * progress;
      const currentLng = startLng + (targetDestination.lng - startLng) * progress;

      setLivePos({ lat: currentLat, lng: currentLng });

      try {
        await api.post('/driver/location', {
          lat: currentLat,
          lng: currentLng,
          speed: Math.round(35 + Math.random() * 20),
          heading: 90,
        });
      } catch (err) {
        // quiet
      }

      if (step >= totalSteps) {
        stopSimulation();
      }
    }, 2000);

    toast.success('Live GPS coordinates streaming over Socket.IO every 2s');
  };

  const stopSimulation = () => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    setSimulatingGPS(false);
  };

  // Driver Trip Workflow: Accept -> Arrived -> Picked Up -> Arrived Hospital -> Complete
  const handleAcceptEmergency = async (emgId) => {
    try {
      await api.patch(`/driver/emergency/${emgId}/accept`);
      toast.success('Emergency dispatch accepted! Navigating to patient...');
      setIncomingAlert(null);
      loadData();
      startSimulation();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept emergency');
    }
  };

  const handleUpdateStatus = async (emgId, nextStatus, note) => {
    try {
      await api.patch(`/driver/emergency/${emgId}/status`, { nextStatus, note });
      toast.success(`Trip status updated: ${nextStatus}`);
      loadData();
      if (nextStatus === 'COMPLETED') {
        stopSimulation();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const getTripNextStep = (status) => {
    switch (status) {
      case 'DISPATCHED':
        return {
          action: () => handleAcceptEmergency(activeEmergency.emergencyId),
          label: 'Accept Emergency Dispatch',
          color: 'btn-emergency',
          icon: Zap,
        };
      case 'EN_ROUTE_TO_PATIENT':
        return {
          action: () => handleUpdateStatus(activeEmergency.emergencyId, 'ARRIVED_AT_PATIENT', 'Ambulance reached patient location'),
          label: 'Mark: Arrived at Patient Location',
          color: 'btn-primary',
          icon: MapPin,
        };
      case 'ARRIVED_AT_PATIENT':
        return {
          action: () => handleUpdateStatus(activeEmergency.emergencyId, 'PATIENT_PICKED_UP', 'Patient secured on board ambulance'),
          label: 'Mark: Patient Picked Up (Boarding Complete)',
          color: 'btn-primary',
          icon: CheckCircle2,
        };
      case 'PATIENT_PICKED_UP':
      case 'EN_ROUTE_TO_HOSPITAL':
        return {
          action: () => handleUpdateStatus(activeEmergency.emergencyId, 'ARRIVED_AT_HOSPITAL', 'Ambulance reached emergency hospital bay'),
          label: 'Mark: Arrived at Hospital ER Bay',
          color: 'btn-success',
          icon: Hospital,
        };
      case 'ARRIVED_AT_HOSPITAL':
        return {
          action: () => handleUpdateStatus(activeEmergency.emergencyId, 'COMPLETED', 'Patient transferred to hospital staff. Ready for next trip'),
          label: 'Complete Trip & Reset to Available',
          color: 'btn-ghost',
          icon: CheckCircle2,
        };
      default:
        return null;
    }
  };

  const nextStep = activeEmergency ? getTripNextStep(activeEmergency.status) : null;

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emergency-500/20 border border-emergency-500/30 text-emergency-400 text-xs font-semibold mb-2">
            <Ambulance className="w-3.5 h-3.5" />
            <span>Emergency Ambulance Driver Terminal</span>
          </div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            {ambulance?.name || 'Ambulance Unit'}
            <span className="text-sm font-mono font-normal text-white/40">
              ({ambulance?.vehicleNumber || 'TN-69-EM-108'})
            </span>
          </h1>
          <p className="text-white/40 text-sm mt-0.5">
            Real-time GPS telemetry, dispatch alerts, and clinical transfer workflow.
          </p>
        </div>

        {/* Online / Offline Switch */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          <button
            onClick={handleToggleOnline}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-lg ${
              ambulance?.online
                ? 'bg-success-600 hover:bg-success-500 text-white shadow-glow-green'
                : 'bg-white/10 hover:bg-white/20 text-white/60'
            }`}
          >
            <Power className="w-4 h-4" />
            {ambulance?.online ? '🟢 ONLINE (AVAILABLE)' : '⚪ OFFLINE (UNAVAILABLE)'}
          </button>

          <button
            onClick={loadData}
            className="btn-ghost py-2.5 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Incoming Emergency Dispatch Popup Banner (If Dispatched) */}
      {(incomingAlert || (activeEmergency && activeEmergency.status === 'DISPATCHED')) && (
        <div className="mb-6 p-5 rounded-2xl bg-emergency-600/90 border-2 border-emergency-400 shadow-2xl text-white animate-bounce-slow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <Zap className="w-6 h-6 text-warning-300 animate-pulse" />
            </div>
            <div>
              <div className="font-black text-base uppercase tracking-wide">
                🚨 NEW EMERGENCY DISPATCH ASSIGNED TO YOU!
              </div>
              <div className="text-xs text-white/90 font-medium mt-0.5">
                Patient: <strong className="text-white">{activeEmergency?.patientName}</strong> • Type:{' '}
                <strong className="uppercase text-warning-300">{activeEmergency?.emergencyType}</strong> • Location:{' '}
                {activeEmergency?.location?.address}
              </div>
            </div>
          </div>

          <button
            onClick={() => handleAcceptEmergency(activeEmergency?.emergencyId)}
            className="btn-success px-6 py-3 text-sm font-black tracking-wide shadow-glow-green uppercase w-full sm:w-auto"
          >
            <CheckCircle2 className="w-5 h-5" /> ACCEPT EMERGENCY DISPATCH
          </button>
        </div>
      )}

      {/* Quick Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-slide-up">
        <div className="glass-card p-4 rounded-xl border border-white/10">
          <div className="text-xs text-white/40 uppercase">Unit Status</div>
          <div className="text-xl font-bold text-white mt-1 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                ambulance?.status === 'AVAILABLE'
                  ? 'bg-success-400 animate-pulse'
                  : ambulance?.status === 'OFFLINE'
                  ? 'bg-white/30'
                  : 'bg-emergency-400 animate-pulse'
              }`}
            />
            {ambulance?.status || 'AVAILABLE'}
          </div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-white/10">
          <div className="text-xs text-white/40 uppercase">Assigned Ambulance</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            {ambulance?.ambulanceId || 'amb-kvp-001'}
          </div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-white/10">
          <div className="text-xs text-white/40 uppercase">Live Speed</div>
          <div className="text-xl font-bold text-medical-400 mt-1 font-mono">
            {simulatingGPS ? '45 km/h' : '0 km/h'}
          </div>
        </div>

        <div className="glass-card p-4 rounded-xl border border-white/10">
          <div className="text-xs text-white/40 uppercase">GPS Stream Status</div>
          <div className="text-xl font-bold text-white mt-1 flex items-center gap-2 text-xs">
            <Signal className={`w-4 h-4 ${simulatingGPS ? 'text-success-400 animate-pulse' : 'text-white/40'}`} />
            {simulatingGPS ? 'Streaming (2s)' : 'Idle'}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Active Trip & Actions (5 cols) */}
        <div className="lg:col-span-5 space-y-4 animate-slide-up">
          {activeEmergency ? (
            /* Active Emergency Trip Card */
            <div className="glass-card p-6 rounded-2xl border border-emergency-500/40 bg-emergency-500/5 space-y-5 shadow-card">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emergency-400 animate-pulse" />
                  <div>
                    <span className="text-[10px] text-emergency-400 uppercase tracking-wider font-bold">
                      Active Incident Workflow
                    </span>
                    <h3 className="text-lg font-black text-white">{activeEmergency.patientName}</h3>
                  </div>
                </div>
                <span className="badge-critical text-xs uppercase">{activeEmergency.emergencyType}</span>
              </div>

              {/* Patient & Location Details */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2 text-white/70">
                  <MapPin className="w-4 h-4 text-emergency-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-white">Patient Location:</div>
                    <div className="text-white/60">{activeEmergency.location?.address}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-white/70">
                  <Phone className="w-4 h-4 text-medical-400 flex-shrink-0" />
                  <span>
                    Contact: <strong className="text-white">{activeEmergency.patientPhone}</strong>
                  </span>
                </div>

                {assignedHospital && (
                  <div className="flex items-start gap-2 text-white/70 pt-2 border-t border-white/5">
                    <Hospital className="w-4 h-4 text-success-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-white">Destination Hospital:</div>
                      <div className="text-success-400 font-semibold">{assignedHospital.name}</div>
                      <div className="text-white/40 text-[11px]">{assignedHospital.address}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Status Badge */}
              <div className="p-3 bg-dark-800/80 rounded-xl border border-white/10 flex items-center justify-between text-xs">
                <span className="text-white/40">Current Phase:</span>
                <span className="font-bold text-warning-400 font-mono">
                  {activeEmergency.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Trip Progression Step Button */}
              {nextStep && (
                <button
                  onClick={nextStep.action}
                  className={`w-full py-3.5 rounded-xl font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg ${nextStep.color}`}
                >
                  <nextStep.icon className="w-4 h-4" />
                  {nextStep.label}
                </button>
              )}

              {/* GPS Stream Toggle */}
              <div className="pt-2 border-t border-white/10 flex gap-2">
                {!simulatingGPS ? (
                  <button
                    onClick={startSimulation}
                    className="flex-1 btn-ghost py-2 text-xs font-bold text-medical-400 hover:text-medical-300 justify-center flex items-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Stream Live GPS (2s)
                  </button>
                ) : (
                  <button
                    onClick={stopSimulation}
                    className="flex-1 btn-ghost py-2 text-xs font-bold text-emergency-400 hover:text-emergency-300 justify-center flex items-center gap-1.5"
                  >
                    <Power className="w-3.5 h-3.5" /> Stop GPS Stream
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Standby Card */
            <div className="glass-card p-10 text-center border-white/10 rounded-2xl space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-white/5 mx-auto flex items-center justify-center text-white/30">
                <Ambulance className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-white">No Active Dispatches</h3>
              <p className="text-white/40 text-xs max-w-xs mx-auto">
                {ambulance?.online
                  ? 'Your unit is ONLINE and registered in the dispatch queue. You will receive an instant audio/visual alert when an emergency is assigned.'
                  : 'You are currently OFFLINE. Toggle ONLINE at the top right to start receiving emergency dispatches.'}
              </p>

              <button
                onClick={loadData}
                className="btn-ghost py-2 px-4 text-xs font-semibold mx-auto mt-2"
              >
                Check for Assignments
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Map & Route Navigation (7 cols) */}
        <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden border border-white/10 h-[600px] flex flex-col">
          <div className="p-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/70">
              <Navigation className="w-4 h-4 text-medical-400 animate-pulse" />
              <span>Live Navigation & GPS Beacon</span>
            </div>
            <span className="text-[11px] text-white/40">
              Coordinates: {livePos.lat.toFixed(4)}, {livePos.lng.toFixed(4)}
            </span>
          </div>

          <div className="flex-1 w-full h-full">
            <MapComponent
              center={livePos}
              zoom={14}
              ambulances={[
                {
                  id: ambulance?.ambulanceId || 'amb-kvp-001',
                  name: ambulance?.name || 'My Ambulance',
                  status: ambulance?.status?.toLowerCase() || 'available',
                  lat: livePos.lat,
                  lng: livePos.lng,
                },
              ]}
              hospitals={
                assignedHospital
                  ? [
                      {
                        id: assignedHospital.hospitalId,
                        name: assignedHospital.name,
                        lat: assignedHospital.location?.lat || 9.1726,
                        lng: assignedHospital.location?.lng || 77.8687,
                        address: assignedHospital.address,
                      },
                    ]
                  : []
              }
              emergencyLocation={activeEmergency?.location}
              height="100%"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
