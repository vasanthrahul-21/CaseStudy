import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, AlertTriangle, Ambulance } from 'lucide-react';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  { role: 'Dispatcher', email: 'dispatcher@emergency.net', password: 'demo1234', icon: '🚨' },
  { role: 'Hospital', email: 'hospital@emergency.net', password: 'demo1234', icon: '🏥' },
  { role: 'Admin', email: 'admin@emergency.net', password: 'demo1234', icon: '⚙️' },
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dispatcher';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('dispatcher');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const result = await login(email, password);
        const userRole = result.profile?.role || 'dispatcher';
        toast.success(`Welcome back! Logged in as ${userRole}`);
        navigate(
          userRole === 'hospital' ? '/hospital' :
          userRole === 'admin' ? '/architecture' : '/dispatcher'
        );
      } else {
        await register(email, password, role, name);
        toast.success('Account created! Welcome to EmergencyNet');
        navigate(role === 'hospital' ? '/hospital' : '/dispatcher');
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        toast.error('Invalid email or password');
      } else if (err.code === 'auth/email-already-in-use') {
        toast.error('Email already registered');
      } else {
        toast.error(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = async (account) => {
    setLoading(true);
    setEmail(account.email);
    setPassword(account.password);
    try {
      // Try login first, create account if not exists
      try {
        const result = await login(account.email, account.password);
        const userRole = result.profile?.role || 'dispatcher';
        toast.success(`Logged in as ${account.role}`);
        navigate(userRole === 'hospital' ? '/hospital' : '/dispatcher');
      } catch (loginErr) {
        // Create demo account
        const roleMap = { Dispatcher: 'dispatcher', Hospital: 'hospital', Admin: 'admin' };
        await register(account.email, account.password, roleMap[account.role], account.role);
        toast.success(`Demo account created: ${account.role}`);
        navigate(account.role === 'Hospital' ? '/hospital' : '/dispatcher');
      }
    } catch (err) {
      toast.error('Failed to login with demo account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-16 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emergency-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-glow-red">
            <Ambulance className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white">Staff Portal</h1>
          <p className="text-white/40 mt-1">Secure access for emergency personnel</p>
        </div>

        {/* Mode toggle */}
        <div className="glass-card p-1 flex mb-6">
          {['login', 'register'].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all capitalize ${
                mode === m
                  ? 'bg-medical-600 text-white shadow-sm'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4 mb-6">
          {mode === 'register' && (
            <div>
              <label className="text-white/60 text-sm mb-2 block">Full Name</label>
              <input
                className="input-field"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label className="text-white/60 text-sm mb-2 block flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" /> Email Address
            </label>
            <input
              className="input-field"
              type="email"
              placeholder="you@emergency.net"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-white/60 text-sm mb-2 block flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" /> Password
            </label>
            <div className="relative">
              <input
                className="input-field pr-12"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-white/60 text-sm mb-2 block">Role</label>
              <select
                className="select-field"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="dispatcher">Dispatcher</option>
                <option value="hospital">Hospital Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center py-3"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Please wait...</>
            ) : (
              <><Shield className="w-4 h-4" /> {mode === 'login' ? 'Sign In' : 'Create Account'}</>
            )}
          </button>
        </form>

        {/* Demo accounts */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-warning-400" />
            <span className="text-warning-400 text-sm font-semibold">Demo Access</span>
          </div>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                onClick={() => loginAsDemo(account)}
                disabled={loading}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all text-left group"
              >
                <span className="text-xl">{account.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-medium group-hover:text-medical-400 transition-colors">
                    {account.role}
                  </div>
                  <div className="text-white/30 text-xs truncate">{account.email}</div>
                </div>
                <span className="text-white/20 text-xs">→</span>
              </button>
            ))}
          </div>
          <p className="text-white/20 text-xs mt-3 text-center">
            Password: <code className="font-mono">demo1234</code> for all demo accounts
          </p>
        </div>
      </div>
    </div>
  );
}
