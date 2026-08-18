import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Ambulance,
  Hospital,
  Activity,
  Shield,
  Zap,
  Clock,
  MapPin,
  ChevronRight,
  Users,
  Radio,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import api from '../api/axios';

const FEATURES = [
  { icon: Zap, title: 'AI-Assisted Dispatch', desc: 'Haversine distance algorithm calculates nearest ambulance & optimal hospital in <2s', color: 'text-warning-400', bg: 'bg-warning-400/10' },
  { icon: MapPin, title: 'Real-Time Socket.IO GPS', desc: 'High-frequency live coordinate streaming between drivers, hospitals, and callers', color: 'text-emergency-400', bg: 'bg-emergency-400/10' },
  { icon: Hospital, title: 'Hospital Resource Sync', desc: 'Real-time ICU, General bed, and Ventilator capacity management with one-click reserve', color: 'text-medical-400', bg: 'bg-medical-400/10' },
  { icon: Shield, title: 'Super Admin Verification', desc: 'Strict admin-verified onboarding for all professional drivers and hospital personnel', color: 'text-success-400', bg: 'bg-success-400/10' },
];

const TECH_STACK = [
  { label: 'Frontend', value: 'React 19 + Tailwind CSS', icon: '⚛️' },
  { label: 'Backend API', value: 'Node.js + Express.js', icon: '🟢' },
  { label: 'Database', value: 'MongoDB Atlas', icon: '🍃' },
  { label: 'Real-time Engine', value: 'Socket.IO WebSockets', icon: '📡' },
  { label: 'Security & RBAC', value: 'JWT + Bcrypt Hashing', icon: '🔐' },
  { label: 'Mapping & Routes', value: 'Google Maps Platform', icon: '🗺️' },
];

export default function LandingPage() {
  const [stats, setStats] = useState({
    ambulancesOnline: 10,
    pendingEmergencies: 0,
    hospitalsActive: 10,
    totalDispatched: 24,
  });
  const [animatedStats, setAnimatedStats] = useState({ amb: 0, pend: 0, hosp: 0, disp: 0 });

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await api.get('/admin/stats');
        setStats({
          ambulancesOnline: res.data.onlineAmbulancesCount || 10,
          pendingEmergencies: res.data.activeEmergenciesCount || 0,
          hospitalsActive: res.data.hospitalsCount || 10,
          totalDispatched: res.data.totalEmergenciesCount || 24,
        });
      } catch (e) {
        setStats({ ambulancesOnline: 10, pendingEmergencies: 1, hospitalsActive: 10, totalDispatched: 24 });
      }
    }
    loadStats();
  }, []);

  // Counter animation
  useEffect(() => {
    const duration = 1200;
    const steps = 30;
    const interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setAnimatedStats({
        amb: Math.round(progress * stats.ambulancesOnline),
        pend: Math.round(progress * stats.pendingEmergencies),
        hosp: Math.round(progress * stats.hospitalsActive),
        disp: Math.round(progress * stats.totalDispatched),
      });
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [stats]);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
        {/* Background elements */}
        <div className="absolute inset-0 hero-grid opacity-40" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-medical-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emergency-600/8 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left content */}
            <div className="animate-fade-in">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emergency-600/20 border border-emergency-500/30 mb-8">
                <div className="w-2 h-2 rounded-full bg-emergency-400 animate-pulse" />
                <span className="text-emergency-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
                  State Emergency Healthcare Network • MongoDB + Socket.IO
                </span>
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight mb-6">
                <span className="text-white">Real-Time</span>
                <br />
                <span className="text-gradient-emergency">Ambulance &</span>
                <br />
                <span className="text-gradient-medical">Hospital Network</span>
              </h1>

              <p className="text-white/60 text-lg sm:text-xl leading-relaxed mb-10 max-w-xl">
                Connecting ambulance drivers, hospital ER teams, dispatchers, and patients with instant dispatch algorithms and live GPS tracking.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <Link
                  to="/emergency"
                  className="btn-emergency text-base px-8 py-4 justify-center sos-pulse"
                >
                  <AlertTriangle className="w-5 h-5" />
                  🚨 Instant SOS Request
                </Link>
                <Link
                  to="/login"
                  className="btn-ghost text-base px-8 py-4 justify-center font-bold"
                >
                  <Shield className="w-5 h-5 text-medical-400" />
                  Staff Portal Login
                </Link>
              </div>

              {/* Live stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Ambulances Live', value: animatedStats.amb, icon: '🚑', color: 'text-success-400' },
                  { label: 'Active EMS', value: animatedStats.pend, icon: '📞', color: 'text-emergency-400' },
                  { label: 'Hospitals', value: animatedStats.hosp, icon: '🏥', color: 'text-medical-400' },
                  { label: 'Handled Today', value: animatedStats.disp, icon: '✅', color: 'text-warning-400' },
                ].map((stat) => (
                  <div key={stat.label} className="glass-card p-3 text-center">
                    <div className="text-2xl mb-1">{stat.icon}</div>
                    <div className={`text-2xl font-black ${stat.color}`}>{stat.value}</div>
                    <div className="text-white/40 text-xs mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Live Dashboard Preview */}
            <div className="hidden lg:flex items-center justify-center animate-fade-in">
              <div className="relative w-full max-w-md">
                <div className="glass-card p-6 border-emergency-500/20 shadow-2xl">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emergency-600 flex items-center justify-center shadow-glow-red">
                      <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-white font-bold text-sm">State EMS Dispatch Center</div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-success-400 animate-pulse" />
                        <span className="text-success-400 text-xs font-semibold">10 Online Units (Kovilpatti Hub)</span>
                      </div>
                    </div>
                  </div>

                  {[
                    { id: 'amb-kvp-001', name: 'Alpha 108 Emergency', status: 'Available', eta: '5 min', color: 'text-success-400', dot: 'bg-success-400' },
                    { id: 'amb-kvp-002', name: 'GH Emergency ICU-2', status: 'En Route', eta: '4 min', color: 'text-warning-400', dot: 'bg-warning-400' },
                    { id: 'amb-kvp-003', name: 'NH-44 Highway Patrol', status: 'Available', eta: '8 min', color: 'text-success-400', dot: 'bg-success-400' },
                  ].map((unit, i) => (
                    <div key={unit.id} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0 text-xs">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${unit.dot} ${i === 1 ? 'animate-pulse' : ''}`} />
                        <div>
                          <div className="text-white font-semibold">{unit.name}</div>
                          <div className="text-white/40 text-[10px] font-mono">{unit.id}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-bold ${unit.color}`}>{unit.status}</div>
                        <div className="text-white/40 text-[10px]">ETA: {unit.eta}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Floating tags */}
                <div className="absolute -top-6 -right-6 glass-card p-3 border-success-500/20 shadow-glow-green animate-bounce-slow">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-success-600 rounded-lg flex items-center justify-center">
                      <span className="text-xs">🛏</span>
                    </div>
                    <div>
                      <div className="text-success-400 text-xs font-bold">85 Free Beds</div>
                      <div className="text-white/30 text-[10px]">Govt District GH</div>
                    </div>
                  </div>
                </div>

                <div className="absolute -bottom-4 -left-4 glass-card p-3 border-medical-500/20 shadow-glow-blue animate-bounce-slow" style={{ animationDelay: '0.5s' }}>
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-medical-400 animate-pulse" />
                    <div>
                      <div className="text-medical-400 text-xs font-bold">Socket.IO Live</div>
                      <div className="text-white/30 text-[10px]">Sub-second updates</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-white mb-4">
              Engineered for <span className="text-gradient-medical">Mission-Critical Emergencies</span>
            </h2>
            <p className="text-white/50 text-base max-w-2xl mx-auto">
              Every second matters during clinical triage. Real-time architecture ensures seamless dispatch to hospital handover.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="glass-card-hover p-6 group rounded-2xl">
                <div className={`w-12 h-12 rounded-2xl ${feature.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="text-white font-bold mb-2 text-base">{feature.title}</h3>
                <p className="text-white/50 text-xs leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-16 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-2">Technology Architecture</h2>
            <p className="text-white/40 text-sm">MongoDB Atlas, Express, React, and Socket.IO</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {TECH_STACK.map((tech) => (
              <div key={tech.label} className="glass-card p-4 text-center group hover:border-medical-500/30 transition-all rounded-xl">
                <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">{tech.icon}</div>
                <div className="text-white/80 text-xs font-bold">{tech.label}</div>
                <div className="text-white/30 text-[11px] mt-0.5">{tech.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emergency-900/30 to-medical-900/30" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Experience the 5-Role Platform Live
          </h2>
          <p className="text-white/50 text-sm mb-8">
            Test the complete workflow: Public SOS $\to$ Dispatcher confirmation $\to$ Driver navigation $\to$ Hospital admission.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/emergency" className="btn-emergency text-sm px-8 py-3.5 justify-center font-bold">
              <AlertTriangle className="w-4 h-4" />
              Try Emergency Request
            </Link>
            <Link to="/register" className="btn-primary text-sm px-8 py-3.5 justify-center font-bold">
              <UserCheck className="w-4 h-4" />
              Driver / Staff Onboarding
            </Link>
            <Link to="/architecture" className="btn-ghost text-sm px-8 py-3.5 justify-center font-bold">
              <ChevronRight className="w-4 h-4" />
              View Architecture Docs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
