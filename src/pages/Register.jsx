import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  Ambulance,
  Hospital,
  Shield,
  User,
  Radio,
  UploadCloud,
  FileCheck,
  CheckCircle2,
  Loader2,
  ArrowRight,
  FileText,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = [
  {
    id: 'PATIENT',
    title: 'Patient / Caller',
    description: 'Request emergency assistance & live track dispatched ambulances',
    icon: User,
    color: 'text-medical-400',
    bg: 'bg-medical-500/20 border-medical-500/40',
    badge: 'Instant Access',
    badgeColor: 'bg-success-500/20 text-success-400 border-success-500/30',
  },
  {
    id: 'DRIVER',
    title: 'Ambulance Driver',
    description: 'Emergency response driver, live GPS tracking & dispatch acceptance',
    icon: Ambulance,
    color: 'text-emergency-400',
    bg: 'bg-emergency-500/20 border-emergency-500/40',
    badge: 'Admin Verification Required',
    badgeColor: 'bg-warning-500/20 text-warning-400 border-warning-500/30',
  },
  {
    id: 'HOSPITAL_STAFF',
    title: 'Hospital Staff',
    description: 'Emergency doctors, coordinators & nurses managing ICU/beds & admissions',
    icon: Hospital,
    color: 'text-medical-400',
    bg: 'bg-medical-500/20 border-medical-500/40',
    badge: 'Admin Verification Required',
    badgeColor: 'bg-warning-500/20 text-warning-400 border-warning-500/30',
  },
  {
    id: 'DISPATCHER',
    title: 'Emergency Dispatcher',
    description: 'Central command coordinator assigning ambulances and monitoring live map',
    icon: Radio,
    color: 'text-warning-400',
    bg: 'bg-warning-500/20 border-warning-500/40',
    badge: 'Admin Verification Required',
    badgeColor: 'bg-warning-500/20 text-warning-400 border-warning-500/30',
  },
];

const STAFF_ROLES = [
  { id: 'EMERGENCY_DOCTOR', label: 'Emergency Physician / Doctor' },
  { id: 'EMERGENCY_COORDINATOR', label: 'Emergency Room (ER) Coordinator' },
  { id: 'NURSE', label: 'Critical Care / Triage Nurse' },
  { id: 'ICU_STAFF', label: 'ICU / Bed Management Specialist' },
];

export default function Register() {
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('DRIVER');
  const [loading, setLoading] = useState(false);
  const [hospitals, setHospitals] = useState([]);

  // Uploaded real files state
  const [identityFile, setIdentityFile] = useState(null);
  const [licenseFile, setLicenseFile] = useState(null);
  const [credentialFile, setCredentialFile] = useState(null);

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    // Driver fields
    licenseNumber: '',
    organization: 'Tamil Nadu 108 Emergency Ambulance Services',
    experienceYears: 3,
    // Hospital staff fields
    hospitalId: '',
    employeeId: '',
    staffRole: 'EMERGENCY_COORDINATOR',
    department: 'Emergency & Trauma Care',
    professionalId: '',
  });

  // Load hospitals list for dropdown
  useEffect(() => {
    async function loadHospitals() {
      try {
        const res = await api.get('/auth/hospitals-list');
        setHospitals(res.data);
        if (res.data.length > 0) {
          setFormData((prev) => ({ ...prev, hospitalId: res.data[0].hospitalId }));
        }
      } catch (err) {
        console.warn('Could not load hospitals:', err.message);
      }
    }
    loadHospitals();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name?.trim() || !formData.email?.trim() || !formData.password) {
      toast.error('Please enter name, email, and password');
      return;
    }

    setLoading(true);

    try {
      // Build FormData for multipart file upload
      const submissionData = new FormData();
      submissionData.append('name', formData.name.trim());
      submissionData.append('email', formData.email.trim());
      submissionData.append('phone', formData.phone.trim() || '+91-98421-00000');
      submissionData.append('password', formData.password);
      submissionData.append('role', selectedRole);

      if (selectedRole === 'DRIVER') {
        submissionData.append('licenseNumber', formData.licenseNumber?.trim() || 'TN-69-DL-2024-001');
        submissionData.append('organization', formData.organization?.trim() || 'Tamil Nadu 108 Emergency');
        submissionData.append('experienceYears', formData.experienceYears || '3');

        if (identityFile) submissionData.append('identityProof', identityFile);
        if (licenseFile) submissionData.append('licenseProof', licenseFile);
      } else if (selectedRole === 'HOSPITAL_STAFF') {
        submissionData.append('hospitalId', formData.hospitalId || 'hosp-kvp-001');
        submissionData.append('employeeId', formData.employeeId?.trim() || 'EMP-001');
        submissionData.append('staffRole', formData.staffRole || 'EMERGENCY_COORDINATOR');
        submissionData.append('department', formData.department?.trim() || 'Emergency Care');
        submissionData.append('professionalId', formData.professionalId?.trim() || 'MED-REG-001');

        if (identityFile) submissionData.append('identityProof', identityFile);
        if (credentialFile) submissionData.append('credentialProof', credentialFile);
      }

      // Axios automatically attaches boundary for FormData
      const res = await api.post('/auth/register', submissionData);

      if (selectedRole === 'PATIENT') {
        toast.success('Account created successfully! Welcome to EmergencyNet.');
        navigate('/emergency');
      } else {
        toast.success(
          'Registration submitted with documents! Your account is PENDING Super Admin verification.'
        );
        navigate('/pending-approval');
      }
    } catch (err) {
      console.error('Registration failed:', err);
      toast.error(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-medical-500/20 border border-medical-500/30 text-medical-400 text-xs font-semibold mb-3">
            <Shield className="w-3.5 h-3.5" />
            <span>Role-Based Onboarding & Document Verification</span>
          </div>
          <h1 className="text-3xl font-black text-white">Create Platform Account</h1>
          <p className="text-white/50 text-sm mt-1 max-w-md mx-auto">
            Join the state-level real-time emergency healthcare network
          </p>
        </div>

        {/* Role Selection Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8 animate-slide-up">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const isSelected = selectedRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRole(r.id)}
                className={`text-left glass-card p-4 rounded-2xl border transition-all duration-200 relative ${
                  isSelected
                    ? `${r.bg} shadow-card ring-2 ring-offset-2 ring-offset-dark-900 ring-medical-500`
                    : 'hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-white/10' : 'bg-white/5'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${r.color}`} />
                  </div>
                  {isSelected && (
                    <CheckCircle2 className="w-5 h-5 text-success-400" />
                  )}
                </div>
                <div className="text-white font-bold text-sm leading-tight">{r.title}</div>
                <div className="text-white/40 text-xs mt-1 line-clamp-2 leading-relaxed">
                  {r.description}
                </div>
                <div className="mt-3">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${r.badgeColor}`}
                  >
                    {r.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="glass-card p-6 sm:p-8 rounded-2xl border border-white/10 space-y-6 animate-slide-up"
        >
          {/* Role Header Info */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-white/40 font-semibold">
                Registering As
              </div>
              <div className="text-lg font-bold text-white flex items-center gap-2">
                <span className="text-medical-400">
                  {ROLES.find((r) => r.id === selectedRole)?.title}
                </span>
              </div>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                ROLES.find((r) => r.id === selectedRole)?.badgeColor
              }`}
            >
              {ROLES.find((r) => r.id === selectedRole)?.badge}
            </span>
          </div>

          {/* Section 1: Basic Information */}
          <div>
            <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-medical-400" /> 1. Personal & Contact Details
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-white/60 mb-1.5 block">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Arun Kumar / Dr. Anitha"
                  value={formData.name}
                  onChange={handleChange}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-white/60 mb-1.5 block">Email Address *</label>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="name@emergency.net"
                  value={formData.email}
                  onChange={handleChange}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-white/60 mb-1.5 block">Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  required
                  placeholder="+91 98421 00000"
                  value={formData.phone}
                  onChange={handleChange}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-white/60 mb-1.5 block">Account Password *</label>
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  className="input-field text-sm"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Driver-Specific Professional Fields */}
          {selectedRole === 'DRIVER' && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Ambulance className="w-4 h-4 text-emergency-400" /> 2. Driver Professional Credentials
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">
                    Commercial Driving License (DL) Number *
                  </label>
                  <input
                    type="text"
                    name="licenseNumber"
                    required
                    placeholder="e.g. TN-69-2018-DL-84920"
                    value={formData.licenseNumber}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">
                    EMS / Ambulance Organization *
                  </label>
                  <input
                    type="text"
                    name="organization"
                    required
                    placeholder="e.g. Tamil Nadu 108 Emergency Service"
                    value={formData.organization}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">
                    Years of Driving / EMS Experience
                  </label>
                  <input
                    type="number"
                    name="experienceYears"
                    min="1"
                    max="35"
                    value={formData.experienceYears}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Hospital Staff-Specific Fields */}
          {selectedRole === 'HOSPITAL_STAFF' && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Hospital className="w-4 h-4 text-medical-400" /> 2. Hospital Assignment & Clinical Role
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs text-white/60 mb-1.5 block">
                    Select Your Hospital *
                  </label>
                  <select
                    name="hospitalId"
                    required
                    value={formData.hospitalId}
                    onChange={handleChange}
                    className="select-field text-sm"
                  >
                    {hospitals.map((h) => (
                      <option key={h.hospitalId} value={h.hospitalId} className="bg-dark-900 text-white">
                        {h.name} — {h.address}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">Staff Role *</label>
                  <select
                    name="staffRole"
                    value={formData.staffRole}
                    onChange={handleChange}
                    className="select-field text-sm"
                  >
                    {STAFF_ROLES.map((sr) => (
                      <option key={sr.id} value={sr.id} className="bg-dark-900 text-white">
                        {sr.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">
                    Hospital Employee / Badge ID *
                  </label>
                  <input
                    type="text"
                    name="employeeId"
                    required
                    placeholder="e.g. GH-DOC-982"
                    value={formData.employeeId}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">
                    Medical / Nursing Council Registration No. *
                  </label>
                  <input
                    type="text"
                    name="professionalId"
                    required
                    placeholder="e.g. TNMC-2015-8492"
                    value={formData.professionalId}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-white/60 mb-1.5 block">Department</label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="input-field text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Real Document Upload Controls (Drivers & Hospital Staff) */}
          {selectedRole !== 'PATIENT' && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-1 flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-warning-400" /> 3. Real Document Attachments Upload
              </h3>
              <p className="text-xs text-white/40 mb-4">
                Upload your real PDF, PNG, or JPG documents from your computer. The Super Administrator will inspect these files before approving your account.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                {/* 1. Identity Proof File Picker */}
                <div className="p-4 bg-dark-800/80 rounded-xl border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-medical-400" /> Identity Document (Aadhaar / ID)
                    </span>
                    {identityFile && <span className="text-[10px] text-success-400 font-bold">Selected ✓</span>}
                  </div>

                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setIdentityFile(e.target.files[0] || null)}
                    className="w-full text-xs text-white/60 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-medical-600/30 file:text-medical-300 hover:file:bg-medical-600/50 cursor-pointer"
                  />

                  {identityFile && (
                    <div className="text-[11px] text-white/50 flex items-center justify-between bg-dark-900/60 p-2 rounded-lg">
                      <span className="truncate max-w-[200px] text-white font-mono">{identityFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setIdentityFile(null)}
                        className="text-emergency-400 hover:text-emergency-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Professional License / Credentials File Picker */}
                {selectedRole === 'DRIVER' ? (
                  <div className="p-4 bg-dark-800/80 rounded-xl border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-emergency-400" /> Commercial Driving License (DL)
                      </span>
                      {licenseFile && <span className="text-[10px] text-success-400 font-bold">Selected ✓</span>}
                    </div>

                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setLicenseFile(e.target.files[0] || null)}
                      className="w-full text-xs text-white/60 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emergency-600/30 file:text-emergency-300 hover:file:bg-emergency-600/50 cursor-pointer"
                    />

                    {licenseFile && (
                      <div className="text-[11px] text-white/50 flex items-center justify-between bg-dark-900/60 p-2 rounded-lg">
                        <span className="truncate max-w-[200px] text-white font-mono">{licenseFile.name}</span>
                        <button
                          type="button"
                          onClick={() => setLicenseFile(null)}
                          className="text-emergency-400 hover:text-emergency-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-dark-800/80 rounded-xl border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-medical-400" /> Medical / Hospital Credential Proof
                      </span>
                      {credentialFile && <span className="text-[10px] text-success-400 font-bold">Selected ✓</span>}
                    </div>

                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setCredentialFile(e.target.files[0] || null)}
                      className="w-full text-xs text-white/60 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-medical-600/30 file:text-medical-300 hover:file:bg-medical-600/50 cursor-pointer"
                    />

                    {credentialFile && (
                      <div className="text-[11px] text-white/50 flex items-center justify-between bg-dark-900/60 p-2 rounded-lg">
                        <span className="truncate max-w-[200px] text-white font-mono">{credentialFile.name}</span>
                        <button
                          type="button"
                          onClick={() => setCredentialFile(null)}
                          className="text-emergency-400 hover:text-emergency-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-4 border-t border-white/10">
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-sm justify-center font-bold tracking-wide"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading Documents & Submitting Application...
                </>
              ) : selectedRole === 'PATIENT' ? (
                <>
                  Create Patient Account <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Upload Documents & Submit for Admin Verification <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          <div className="text-center text-xs text-white/40">
            Already have an active or verified account?{' '}
            <Link to="/login" className="text-medical-400 hover:underline font-semibold">
              Log in here
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
