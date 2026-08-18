import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Clock, ShieldAlert, ArrowLeft, CheckCircle2, FileText, Phone } from 'lucide-react';

export default function PendingApproval() {
  const { pendingUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen pt-24 pb-12 flex items-center justify-center px-4">
      <div className="max-w-lg w-full glass-card p-8 border-warning-500/30 text-center animate-fade-in shadow-2xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-warning-500/10 rounded-full blur-2xl" />
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-medical-500/10 rounded-full blur-2xl" />

        <div className="w-16 h-16 bg-warning-500/20 border border-warning-500/40 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Clock className="w-8 h-8 text-warning-400 animate-pulse" />
        </div>

        <span className="text-xs uppercase tracking-widest px-3 py-1 rounded-full bg-warning-500/10 text-warning-400 border border-warning-500/30 font-bold">
          Account Status: PENDING VERIFICATION
        </span>

        <h1 className="text-2xl font-black text-white mt-4 mb-2">
          Awaiting Super Admin Approval
        </h1>

        <p className="text-white/60 text-sm leading-relaxed mb-6">
          Thank you for registering with the <strong className="text-white">State Emergency Response Platform</strong>. 
          To ensure clinical safety and compliance, all professional roles (<span className="text-medical-400 font-semibold">{pendingUser?.role || 'Driver / Hospital Staff'}</span>) must undergo document and credential verification by the <strong className="text-white">Super Administrator</strong> before access is granted.
        </p>

        {/* Verification Checklist */}
        <div className="bg-dark-800/80 rounded-xl p-4 border border-white/10 text-left space-y-3 mb-6">
          <div className="text-xs font-bold text-white/40 uppercase tracking-wider">
            Verification Pipeline
          </div>
          <div className="flex items-center gap-3 text-xs text-white/70">
            <CheckCircle2 className="w-4 h-4 text-success-400 flex-shrink-0" />
            <span>Personal & Contact Information Submitted</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-white/70">
            <CheckCircle2 className="w-4 h-4 text-success-400 flex-shrink-0" />
            <span>Professional License / Hospital Identification Uploaded</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-warning-400 font-medium">
            <Clock className="w-4 h-4 text-warning-400 animate-spin flex-shrink-0" />
            <span>Super Administrator Credential Review in Progress</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-3">
          <button
            onClick={handleLogout}
            className="w-full btn-primary py-3 text-sm justify-center"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Staff Login
          </button>
          <Link
            to="/architecture"
            className="block text-xs text-medical-400 hover:underline"
          >
            View System Architecture & Security Compliance Docs
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 text-white/40 text-xs flex items-center justify-center gap-2">
          <Phone className="w-3.5 h-3.5" />
          <span>Support Helpline: 108 (EMS State Admin Cell)</span>
        </div>
      </div>
    </div>
  );
}
