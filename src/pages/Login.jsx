import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Ambulance,
  Hospital,
  Shield,
  Radio,
  UserCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertTriangle,
  Loader2,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  {
    role: 'Super Admin',
    roleKey: 'ADMIN',
    email: 'admin@emergency.net',
    password: 'demo1234',
    icon: Shield,
    color: 'text-purple-400',
    border: 'border-purple-500/30 hover:border-purple-500',
    desc: 'Verify drivers, staff, hospitals & overall platform',
  },
  {
    role: 'Dispatcher',
    roleKey: 'DISPATCHER',
    email: 'dispatcher@emergency.net',
    password: 'demo1234',
    icon: Radio,
    color: 'text-warning-400',
    border: 'border-warning-500/30 hover:border-warning-500',
    desc: 'Assign ambulances, review recommendations & live map',
  },
  {
    role: 'Ambulance Driver',
    roleKey: 'DRIVER',
    email: 'driver@emergency.net',
    password: 'demo1234',
    icon: Ambulance,
    color: 'text-emergency-400',
    border: 'border-emergency-500/30 hover:border-emergency-500',
    desc: 'Go online/offline, stream live GPS & manage trip status',
  },
  {
    role: 'Hospital Staff',
    roleKey: 'HOSPITAL_STAFF',
    email: 'hospital@emergency.net',
    password: 'demo1234',
    icon: Hospital,
    color: 'text-medical-400',
    border: 'border-medical-500/30 hover:border-medical-500',
    desc: 'Manage ICU/beds, accept patients & clinical handover',
  },
  {
    role: 'Pending Applicant (Demo)',
    roleKey: 'PENDING',
    email: 'pending.driver@emergency.net',
    password: 'demo1234',
    icon: Clock,
    color: 'text-amber-400',
    border: 'border-amber-500/30 hover:border-amber-500',
    desc: 'Test verification block: See awaiting approval UI',
  },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const redirectByRole = (user) => {
    if (user.role === 'ADMIN') navigate('/admin');
    else if (user.role === 'DRIVER') navigate('/driver');
    else if (user.role === 'HOSPITAL_STAFF') navigate('/hospital');
    else if (user.role === 'DISPATCHER') navigate('/dispatcher');
    else navigate('/emergency');
  };

  const handleLogin = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      toast.error('Please enter email and password');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      redirectByRole(user);
    } catch (err) {
      setErrorMsg(err.message);
      if (err.message.includes('awaiting Super Admin verification') || err.message.includes('PENDING')) {
        navigate('/pending-approval');
      } else {
        toast.error(err.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    login(acc.email, acc.password)
      .then((user) => {
        toast.success(`Logged in as ${acc.role}`);
        redirectByRole(user);
      })
      .catch((err) => {
        if (acc.roleKey === 'PENDING') {
          navigate('/pending-approval');
        } else {
          toast.error(err.message || 'Login failed');
        }
      });
  };

  return (
    <div className="min-h-screen pt-20 pb-12 flex items-center justify-center px-4">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-medical-500/20 border border-medical-500/30 text-medical-400 text-xs font-semibold mb-3">
            <Shield className="w-3.5 h-3.5" />
            <span>MongoDB + JWT Authenticated Portal</span>
          </div>
          <h1 className="text-3xl font-black text-white">Emergency Healthcare Portal</h1>
          <p className="text-white/50 text-sm mt-1">
            Sign in to access your role-based dashboard
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Quick Demo Access (Left 7 cols) */}
          <div className="lg:col-span-7 space-y-3 animate-slide-up">
            <div className="text-xs uppercase tracking-wider text-white/40 font-bold mb-2">
              ⚡ Quick Demo 1-Click Login (5 System Roles)
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    onClick={() => handleQuickLogin(acc)}
                    className={`text-left glass-card p-4 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card flex flex-col justify-between ${acc.border}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                          <Icon className={`w-4 h-4 ${acc.color}`} />
                        </div>
                        <span className="text-[10px] text-white/40 font-mono">demo1234</span>
                      </div>
                      <div className="text-white font-bold text-sm">{acc.role}</div>
                      <div className="text-white/40 text-xs font-mono mt-0.5">{acc.email}</div>
                      <div className="text-white/50 text-xs mt-2 leading-relaxed">
                        {acc.desc}
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-1 text-xs font-semibold text-white/70">
                      <span>Log in as {acc.role}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Credentials Form (Right 5 cols) */}
          <div className="lg:col-span-5 animate-slide-up">
            <form
              onSubmit={handleLogin}
              className="glass-card p-6 rounded-2xl border border-white/10 space-y-4 shadow-card"
            >
              <div className="text-white font-bold text-base border-b border-white/10 pb-3">
                Account Sign In
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-emergency-500/10 border border-emergency-500/30 text-emergency-400 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="text-xs text-white/60 mb-1 block">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@emergency.net"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-white/60 mb-1 block">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-10 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 text-sm justify-center font-bold"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Verifying Credentials...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-3 border-t border-white/10 text-center">
                <p className="text-xs text-white/40 mb-2">New ambulance driver or hospital staff?</p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 text-xs text-medical-400 font-semibold hover:underline"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Register Account for Admin Verification
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
