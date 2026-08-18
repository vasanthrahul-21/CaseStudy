import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Ambulance,
  Hospital,
  Shield,
  Radio,
  User,
  LogOut,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getNavLinks = () => {
    if (!user) {
      return [
        { to: '/emergency', label: 'SOS Emergency', highlight: true },
        { to: '/architecture', label: 'Case Study' },
        { to: '/login', label: 'Staff Login' },
        { to: '/register', label: 'Register' },
      ];
    }

    if (user.role === 'ADMIN') {
      return [
        { to: '/admin', label: 'Super Admin' },
        { to: '/dispatcher', label: 'Dispatcher' },
        { to: '/hospital', label: 'Hospital' },
        { to: '/driver', label: 'Driver' },
        { to: '/fleet', label: 'Fleet' },
        { to: '/architecture', label: 'Architecture' },
      ];
    }

    if (user.role === 'DISPATCHER') {
      return [
        { to: '/dispatcher', label: 'Dispatcher Queue' },
        { to: '/fleet', label: 'Fleet Telemetry' },
        { to: '/architecture', label: 'Architecture' },
      ];
    }

    if (user.role === 'DRIVER') {
      return [
        { to: '/driver', label: 'Driver Console' },
        { to: '/architecture', label: 'Architecture' },
      ];
    }

    if (user.role === 'HOSPITAL_STAFF') {
      return [
        { to: '/hospital', label: 'Hospital ER & Beds' },
        { to: '/architecture', label: 'Architecture' },
      ];
    }

    // Default PATIENT
    return [
      { to: '/emergency', label: 'Request SOS', highlight: true },
      { to: '/architecture', label: 'Case Study' },
    ];
  };

  const navLinks = getNavLinks();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-900/85 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="w-9 h-9 bg-emergency-600 rounded-xl flex items-center justify-center shadow-glow-red group-hover:scale-105 transition-transform">
                <Ambulance className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-success-500 rounded-full border-2 border-dark-900 animate-pulse" />
            </div>
            <div>
              <span className="font-black text-white text-base tracking-tight leading-none flex items-center gap-1.5">
                EmergencyNet
                <span className="text-[10px] bg-medical-500/20 text-medical-400 px-1.5 py-0.5 rounded font-mono font-normal">
                  MongoDB
                </span>
              </span>
              <div className="text-[11px] text-white/40 font-medium">State Emergency Network</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  location.pathname === link.to
                    ? 'bg-medical-600/20 text-medical-400 border border-medical-500/30'
                    : link.highlight
                    ? 'bg-emergency-600/20 text-emergency-400 border border-emergency-500/30 hover:bg-emergency-600/30'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {link.highlight && <span className="mr-1">🚨</span>}
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side user badge / logout */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                  <Shield className="w-3.5 h-3.5 text-medical-400" />
                  <span className="text-white/80 font-semibold">{user.name?.split(' ')[0]}</span>
                  <span className="text-[10px] bg-medical-500/20 text-medical-400 px-1.5 py-0.2 rounded uppercase font-bold">
                    {user.role}
                  </span>
                </div>

                <button
                  onClick={handleLogout}
                  className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1 text-white/60 hover:text-white"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login" className="btn-ghost py-1.5 px-3 text-xs">
                  Staff Login
                </Link>
                <Link to="/register" className="btn-primary py-1.5 px-3 text-xs font-bold">
                  Register
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              className="md:hidden btn-ghost p-2"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden pb-4 border-t border-white/10 pt-3 animate-fade-in space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={`block px-4 py-2 rounded-xl text-xs font-bold ${
                  location.pathname === link.to
                    ? 'bg-medical-600/20 text-medical-400'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
