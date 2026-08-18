import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useSocket } from '../hooks/useSocket';
import {
  Hospital,
  Activity,
  Bed,
  Plus,
  Minus,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  MapPin,
  Ambulance,
  User,
  ShieldAlert,
  Loader2,
  RefreshCw,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function HospitalDashboard() {
  const { socket } = useSocket();

  const [hospital, setHospital] = useState(null);
  const [incomingPatients, setIncomingPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [hospRes, incomingRes] = await Promise.all([
        api.get('/hospital/my-hospital'),
        api.get('/hospital/incoming'),
      ]);
      setHospital(hospRes.data);
      setIncomingPatients(incomingRes.data);
    } catch (err) {
      console.warn('Error loading hospital staff data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Listen to new incoming patients via socket
  useEffect(() => {
    if (!socket) return;

    socket.on('hospital:incoming:new', (emg) => {
      toast.custom((t) => (
        <div className="bg-emergency-600 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3 border border-white/20">
          <Activity className="w-6 h-6 animate-pulse text-white" />
          <div>
            <div className="font-bold text-sm">🚨 NEW INCOMING AMBULANCE ALERT</div>
            <div className="text-xs text-white/80">
              Patient {emg.patientName} ({emg.emergencyType}) is en route to your facility.
            </div>
          </div>
        </div>
      ));
      loadData();
    });

    socket.on('hospital:patient:update', () => {
      loadData();
    });

    return () => {
      socket.off('hospital:incoming:new');
      socket.off('hospital:patient:update');
    };
  }, [socket]);

  // Adjust bed / ICU resources
  const updateResource = async (type, delta) => {
    if (!hospital) return;

    const updated = JSON.parse(JSON.stringify(hospital));
    if (type === 'icu') {
      updated.icu.available = Math.max(0, Math.min(updated.icu.total, updated.icu.available + delta));
    } else if (type === 'generalBeds') {
      updated.generalBeds.available = Math.max(0, Math.min(updated.generalBeds.total, updated.generalBeds.available + delta));
    } else if (type === 'emergencyRooms') {
      updated.emergencyRooms.available = Math.max(0, Math.min(updated.emergencyRooms.total, updated.emergencyRooms.available + delta));
    } else if (type === 'ventilators') {
      updated.ventilators.available = Math.max(0, Math.min(updated.ventilators.total, updated.ventilators.available + delta));
    }

    setHospital(updated);

    try {
      await api.patch('/hospital/resources', {
        hospitalId: hospital.hospitalId,
        icu: updated.icu,
        generalBeds: updated.generalBeds,
        emergencyRooms: updated.emergencyRooms,
        ventilators: updated.ventilators,
      });
      toast.success('Bed resources updated and synchronized across network');
    } catch (err) {
      toast.error('Failed to update bed resources');
      loadData();
    }
  };

  // Accept incoming patient
  const handleAccept = async (emergencyId) => {
    try {
      await api.patch(`/hospital/emergency/${emergencyId}/accept`);
      toast.success('Patient accepted! Emergency team and bed reservation confirmed.');
      loadData();
    } catch (err) {
      toast.error('Failed to accept patient');
    }
  };

  // Reject / No Capacity -> Re-route
  const handleRejectNoCapacity = async (emergencyId) => {
    try {
      const res = await api.patch(`/hospital/emergency/${emergencyId}/reject`);
      toast.success(res.data.message || 'Patient re-routed to next available hospital');
      loadData();
    } catch (err) {
      toast.error('Failed to reject patient');
    }
  };

  // Patient clinical stage progression
  const handleClinicalStatus = async (emergencyId, nextStatus, note) => {
    try {
      await api.patch(`/hospital/patient/${emergencyId}/status`, { nextStatus, note });
      toast.success(`Patient stage updated: ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error('Failed to update clinical stage');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-medical-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="glass-card p-6 rounded-2xl border border-white/10 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-medical-500/20 text-medical-400 border border-medical-500/30 flex items-center justify-center">
            <Hospital className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white">{hospital?.name || 'Govt District Headquarters Hospital'}</h1>
              <span className="badge-available">OPERATIONAL</span>
            </div>
            <p className="text-white/40 text-xs mt-0.5">{hospital?.address} • Phone: {hospital?.contact}</p>
          </div>
        </div>

        <button
          onClick={loadData}
          className="btn-ghost py-2 text-xs flex items-center gap-1.5 self-start md:self-center"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Live Resource Control Center (Grid of 4) */}
      <div className="mb-8">
        <div className="text-xs uppercase tracking-wider text-white/40 font-bold mb-3 flex items-center gap-2">
          <Bed className="w-4 h-4 text-medical-400" /> Real-Time Bed & Critical Equipment Management
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-up">
          {/* ICU Beds */}
          <div className="glass-card p-5 rounded-2xl border border-emergency-500/30 bg-emergency-500/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emergency-400 uppercase tracking-wider">ICU Beds</span>
              <span className="text-xs text-white/40 font-mono">Total: {hospital?.icu?.total}</span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">{hospital?.icu?.available}</div>
              <div className="text-white/40 text-xs">Available right now</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updateResource('icu', -1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-emergency-500/20"
              >
                <Minus className="w-3.5 h-3.5" /> Occupa
              </button>
              <button
                onClick={() => updateResource('icu', 1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-success-500/20"
              >
                <Plus className="w-3.5 h-3.5" /> Free
              </button>
            </div>
          </div>

          {/* General Beds */}
          <div className="glass-card p-5 rounded-2xl border border-medical-500/30 bg-medical-500/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-medical-400 uppercase tracking-wider">General Beds</span>
              <span className="text-xs text-white/40 font-mono">Total: {hospital?.generalBeds?.total}</span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">{hospital?.generalBeds?.available}</div>
              <div className="text-white/40 text-xs">Available right now</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updateResource('generalBeds', -1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-emergency-500/20"
              >
                <Minus className="w-3.5 h-3.5" /> Occupy
              </button>
              <button
                onClick={() => updateResource('generalBeds', 1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-success-500/20"
              >
                <Plus className="w-3.5 h-3.5" /> Free
              </button>
            </div>
          </div>

          {/* Emergency Rooms */}
          <div className="glass-card p-5 rounded-2xl border border-warning-500/30 bg-warning-500/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-warning-400 uppercase tracking-wider">ER Bays</span>
              <span className="text-xs text-white/40 font-mono">Total: {hospital?.emergencyRooms?.total}</span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">{hospital?.emergencyRooms?.available}</div>
              <div className="text-white/40 text-xs">Available ER suites</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updateResource('emergencyRooms', -1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-emergency-500/20"
              >
                <Minus className="w-3.5 h-3.5" /> Occupy
              </button>
              <button
                onClick={() => updateResource('emergencyRooms', 1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-success-500/20"
              >
                <Plus className="w-3.5 h-3.5" /> Free
              </button>
            </div>
          </div>

          {/* Ventilators */}
          <div className="glass-card p-5 rounded-2xl border border-purple-500/30 bg-purple-500/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Ventilators</span>
              <span className="text-xs text-white/40 font-mono">Total: {hospital?.ventilators?.total}</span>
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">{hospital?.ventilators?.available}</div>
              <div className="text-white/40 text-xs">Ready for deployment</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updateResource('ventilators', -1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-emergency-500/20"
              >
                <Minus className="w-3.5 h-3.5" /> Deploy
              </button>
              <button
                onClick={() => updateResource('ventilators', 1)}
                className="flex-1 btn-ghost py-1 text-xs justify-center hover:bg-success-500/20"
              >
                <Plus className="w-3.5 h-3.5" /> Release
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Emergency Patients Queue */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs uppercase tracking-wider text-white/40 font-bold flex items-center gap-2">
            <Activity className="w-4 h-4 text-emergency-400" /> Incoming & Active Patient Queue ({incomingPatients.length})
          </div>
          <span className="text-xs text-white/40">Real-time sync via Socket.IO</span>
        </div>

        {incomingPatients.length === 0 ? (
          <div className="glass-card p-12 text-center border-white/10 rounded-2xl">
            <CheckCircle2 className="w-10 h-10 text-success-400 mx-auto mb-2" />
            <h3 className="text-white font-bold text-base">No Incoming Emergencies</h3>
            <p className="text-white/40 text-xs mt-1">
              Your hospital triage team is ready. As soon as dispatchers route an ambulance to your facility, the emergency case will appear here.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 animate-slide-up">
            {incomingPatients.map((emg) => {
              const isAwaiting = emg.hospitalResponse === 'AWAITING';
              return (
                <div
                  key={emg.emergencyId}
                  className={`glass-card p-5 rounded-2xl border space-y-4 ${
                    isAwaiting
                      ? 'border-emergency-500/60 bg-emergency-500/5 shadow-glow-red ring-1 ring-emergency-500/30'
                      : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-black text-lg">{emg.patientName}</span>
                        <span className="badge-critical uppercase text-[10px]">{emg.emergencyType}</span>
                      </div>
                      <div className="text-white/40 text-xs mt-0.5">
                        Severity: <strong className="text-white">{emg.severity}</strong> • Age/Gender: {emg.patientAge || 35} / {emg.patientGender || 'M'}
                      </div>
                    </div>

                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white font-mono">
                      {emg.emergencyId}
                    </span>
                  </div>

                  {/* Ambulance info */}
                  {emg.ambulance && (
                    <div className="p-3 bg-dark-700/60 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Ambulance className="w-4 h-4 text-warning-400" />
                        <div>
                          <div className="text-white font-bold">{emg.ambulance.name}</div>
                          <div className="text-white/40">{emg.ambulance.driverName} • {emg.ambulance.driverPhone}</div>
                        </div>
                      </div>
                      <span className="text-warning-400 font-bold bg-warning-500/10 px-2 py-1 rounded">
                        {emg.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  )}

                  {/* Location & Details */}
                  <div className="text-xs text-white/70 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emergency-400 flex-shrink-0 mt-0.5" />
                      <span>{emg.location?.address}</span>
                    </div>
                    {emg.description && (
                      <p className="text-white/50 text-xs italic pl-5">"{emg.description}"</p>
                    )}
                  </div>

                  {/* Action Bar: Accept / Reject OR Clinical Flow */}
                  <div className="pt-3 border-t border-white/10">
                    {isAwaiting ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAccept(emg.emergencyId)}
                          className="flex-1 btn-success py-2 text-xs font-bold justify-center flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" /> ACCEPT & RESERVE BED
                        </button>
                        <button
                          onClick={() => handleRejectNoCapacity(emg.emergencyId)}
                          className="flex-1 btn-ghost py-2 text-xs font-bold text-emergency-400 hover:bg-emergency-500/20 border-emergency-500/30 justify-center flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" /> NO CAPACITY (RE-ROUTE)
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-white/50">
                          <span>Clinical Status: <strong className="text-medical-400">{emg.status.replace(/_/g, ' ')}</strong></span>
                          <span className="text-success-400 font-bold">✓ Hospital Reserved</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {emg.status === 'ARRIVED_AT_HOSPITAL' && (
                            <button
                              onClick={() => handleClinicalStatus(emg.emergencyId, 'UNDER_TREATMENT', 'Patient admitted to emergency trauma bay for triage and stabilization')}
                              className="btn-primary py-1.5 text-xs font-bold"
                            >
                              Mark: PATIENT RECEIVED & UNDER TREATMENT
                            </button>
                          )}

                          {emg.status === 'UNDER_TREATMENT' && (
                            <>
                              <button
                                onClick={() => handleClinicalStatus(emg.emergencyId, 'ADMITTED_ICU', 'Patient moved to Intensive Care Unit')}
                                className="bg-emergency-600/30 text-emergency-400 border border-emergency-500/40 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emergency-600/50"
                              >
                                Admit to ICU
                              </button>
                              <button
                                onClick={() => handleClinicalStatus(emg.emergencyId, 'ADMITTED_GENERAL_WARD', 'Patient stabilized and moved to General Ward')}
                                className="bg-medical-600/30 text-medical-400 border border-medical-500/40 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-medical-600/50"
                              >
                                Admit to Ward
                              </button>
                            </>
                          )}

                          {(emg.status === 'ADMITTED_ICU' || emg.status === 'ADMITTED_GENERAL_WARD') && (
                            <button
                              onClick={() => handleClinicalStatus(emg.emergencyId, 'DISCHARGED', 'Patient recovered and officially discharged. Bed released.')}
                              className="btn-success py-1.5 text-xs font-bold"
                            >
                              Discharge & Release Bed
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
