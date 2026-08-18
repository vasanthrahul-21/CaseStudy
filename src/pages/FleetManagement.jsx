import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useSocket } from '../hooks/useSocket';
import MapComponent from '../components/MapComponent';
import {
  Ambulance,
  Activity,
  Navigation,
  Power,
  Signal,
  Gauge,
  RefreshCw,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function FleetManagement() {
  const { socket } = useSocket();

  const [ambulances, setAmbulances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapCenter] = useState({ lat: 9.1726, lng: 77.8687 });

  const loadAmbulances = async () => {
    try {
      const res = await api.get('/dispatcher/ambulances');
      setAmbulances(res.data);
    } catch (err) {
      console.warn('Error loading fleet:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAmbulances();
  }, []);

  // Real-time position and status updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    socket.on('ambulance:location:changed', ({ ambulanceId, currentLocation, speed, heading }) => {
      setAmbulances((prev) =>
        prev.map((amb) =>
          amb.ambulanceId === ambulanceId
            ? { ...amb, currentLocation, speed, heading, lastUpdated: new Date() }
            : amb
        )
      );
    });

    socket.on('ambulance:status:changed', (updatedAmb) => {
      setAmbulances((prev) =>
        prev.map((amb) => (amb.ambulanceId === updatedAmb.ambulanceId ? updatedAmb : amb))
      );
    });

    return () => {
      socket.off('ambulance:location:changed');
      socket.off('ambulance:status:changed');
    };
  }, [socket]);

  const availableCount = ambulances.filter((a) => a.status === 'AVAILABLE' && a.online).length;
  const dispatchedCount = ambulances.filter((a) => a.status !== 'AVAILABLE' && a.status !== 'OFFLINE').length;
  const offlineCount = ambulances.filter((a) => !a.online || a.status === 'OFFLINE').length;

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Ambulance className="w-8 h-8 text-emergency-400" />
            Ambulance Fleet Telemetry
          </h1>
          <p className="text-white/40 mt-1">Real-time GPS tracking and operational readiness for all emergency vehicles</p>
        </div>

        <div className="flex gap-2">
          {[
            { label: 'Available', value: availableCount, color: 'text-success-400', dot: 'bg-success-400' },
            { label: 'Dispatched', value: dispatchedCount, color: 'text-warning-400', dot: 'bg-warning-400' },
            { label: 'Offline', value: offlineCount, color: 'text-white/30', dot: 'bg-gray-500' },
          ].map((s) => (
            <div key={s.label} className="glass-card px-4 py-2 flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${s.dot}`} />
              <span className={`font-bold ${s.color}`}>{s.value}</span>
              <span className="text-white/40 text-xs">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Fleet List (5 cols) */}
        <div className="lg:col-span-5 space-y-3 animate-slide-up max-h-[600px] overflow-y-auto pr-1">
          {ambulances.map((amb) => {
            const isOnline = amb.online && amb.status !== 'OFFLINE';
            return (
              <div key={amb.ambulanceId} className="glass-card p-4 rounded-2xl border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isOnline ? 'bg-success-500/20 text-success-400' : 'bg-white/5 text-white/30'
                      }`}
                    >
                      <Ambulance className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-bold text-sm">{amb.name}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                            isOnline
                              ? 'bg-success-500/20 text-success-400 border-success-500/30'
                              : 'bg-white/5 text-white/40 border-white/10'
                          }`}
                        >
                          {amb.status}
                        </span>
                      </div>
                      <div className="text-white/40 text-xs mt-0.5">
                        {amb.vehicleNumber} • Driver: {amb.driverName}
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] px-2 py-1 bg-medical-500/10 text-medical-400 font-mono rounded">
                    {amb.type}
                  </span>
                </div>

                {/* Telemetry info */}
                <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-xs text-white/40">
                  <div className="flex items-center gap-1.5 font-mono">
                    <Signal className="w-3.5 h-3.5 text-success-400" />
                    <span>
                      {amb.currentLocation?.lat.toFixed(4)}, {amb.currentLocation?.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5" />
                    <span>{amb.speed || 0} km/h</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Map (7 cols) */}
        <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden border border-white/10 h-[600px] flex flex-col animate-slide-in-right">
          <div className="p-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/70">
              <Activity className="w-4 h-4 text-success-400 animate-pulse" />
              <span>Live Fleet Tracking Map</span>
            </div>
            <span className="text-white/40 text-xs">Updates via Socket.IO stream</span>
          </div>

          <div className="flex-1 w-full h-full">
            <MapComponent
              center={mapCenter}
              zoom={12}
              ambulances={ambulances.map((a) => ({
                id: a.ambulanceId,
                name: a.name,
                status: a.status.toLowerCase(),
                lat: a.currentLocation?.lat || 9.1726,
                lng: a.currentLocation?.lng || 77.8687,
              }))}
              hospitals={[]}
              height="100%"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
