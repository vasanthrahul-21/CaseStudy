import { useEffect, useState } from 'react';
import api from '../api/axios';
import {
  Shield,
  UserCheck,
  UserX,
  Clock,
  Ambulance,
  Hospital,
  Activity,
  FileText,
  FileCheck,
  CheckCircle2,
  XCircle,
  Eye,
  ExternalLink,
  RefreshCw,
  Phone,
  Mail,
  AlertTriangle,
  ChevronRight,
  Download,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function SuperAdminDashboard() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'users'

  // Document preview state
  const [previewDoc, setPreviewDoc] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, statsRes, usersRes] = await Promise.all([
        api.get('/admin/pending-users'),
        api.get('/admin/stats'),
        api.get('/admin/users'),
      ]);
      setPendingUsers(pendingRes.data);
      setStats(statsRes.data);
      setAllUsers(usersRes.data);
    } catch (err) {
      toast.error('Failed to load admin verification data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (userId, name) => {
    try {
      await api.patch(`/admin/users/${userId}/approve`);
      toast.success(`Approved ${name}! Account is now VERIFIED.`);
      fetchData();
      if (selectedUser?._id === userId) setSelectedUser(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleReject = async () => {
    if (!selectedUser) return;
    try {
      await api.patch(`/admin/users/${selectedUser._id}/reject`, { reason: rejectReason });
      toast.success(`Rejected ${selectedUser.name}`);
      setShowRejectModal(false);
      setRejectReason('');
      fetchData();
      setSelectedUser(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    }
  };

  const getDocFullUrl = (docUrl) => {
    if (!docUrl) return '#';
    if (docUrl.startsWith('http')) return docUrl;
    return `http://localhost:5001${docUrl}`;
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 animate-fade-in">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-400 text-xs font-semibold mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Super Administrator Control Authority</span>
          </div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            Platform Verification & Governance
          </h1>
          <p className="text-white/40 text-sm mt-1">
            Review applicant uploaded documents, inspect credentials, and manage platform verification status.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="btn-ghost py-2 text-xs flex items-center gap-2 self-start sm:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Feed
        </button>
      </div>

      {/* Overview Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8 animate-slide-up">
          <div className="glass-card p-4 rounded-xl border border-warning-500/30 bg-warning-500/5">
            <div className="flex items-center justify-between text-warning-400 mb-1">
              <span className="text-xs font-semibold uppercase">Pending</span>
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">{stats.pendingCount}</div>
            <div className="text-white/40 text-[11px]">Awaiting review</div>
          </div>

          <div className="glass-card p-4 rounded-xl border border-success-500/30 bg-success-500/5">
            <div className="flex items-center justify-between text-success-400 mb-1">
              <span className="text-xs font-semibold uppercase">Verified</span>
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">{stats.verifiedCount}</div>
            <div className="text-white/40 text-[11px]">Active staff/drivers</div>
          </div>

          <div className="glass-card p-4 rounded-xl border border-emergency-500/30 bg-emergency-500/5">
            <div className="flex items-center justify-between text-emergency-400 mb-1">
              <span className="text-xs font-semibold uppercase">Ambulances</span>
              <Ambulance className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">
              {stats.onlineAmbulancesCount} <span className="text-xs text-white/40 font-normal">/ {stats.ambulancesCount}</span>
            </div>
            <div className="text-white/40 text-[11px]">Currently online</div>
          </div>

          <div className="glass-card p-4 rounded-xl border border-medical-500/30 bg-medical-500/5">
            <div className="flex items-center justify-between text-medical-400 mb-1">
              <span className="text-xs font-semibold uppercase">Hospitals</span>
              <Hospital className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">{stats.hospitalsCount}</div>
            <div className="text-white/40 text-[11px]">Network centers</div>
          </div>

          <div className="glass-card p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs font-semibold uppercase">Active EMS</span>
              <Activity className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">{stats.activeEmergenciesCount}</div>
            <div className="text-white/40 text-[11px]">In progress now</div>
          </div>

          <div className="glass-card p-4 rounded-xl border border-purple-500/30 bg-purple-500/5">
            <div className="flex items-center justify-between text-purple-400 mb-1">
              <span className="text-xs font-semibold uppercase">Total Users</span>
              <Shield className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-white">{stats.totalUsers}</div>
            <div className="text-white/40 text-[11px]">System accounts</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-4 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'pending'
              ? 'bg-warning-500/20 text-warning-400 border border-warning-500/40'
              : 'text-white/50 hover:text-white hover:bg-white/5'
          }`}
        >
          <Clock className="w-4 h-4" /> Pending Approvals ({pendingUsers.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-medical-500/20 text-medical-400 border border-medical-500/40'
              : 'text-white/50 hover:text-white hover:bg-white/5'
          }`}
        >
          <UserCheck className="w-4 h-4" /> Master Users Directory ({allUsers.length})
        </button>
      </div>

      {/* TAB 1: PENDING VERIFICATIONS QUEUE */}
      {activeTab === 'pending' && (
        <div className="grid lg:grid-cols-12 gap-6 animate-fade-in">
          {/* Applications List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-white/40 font-bold uppercase tracking-wider mb-1">
              <span>Pending Applicants ({pendingUsers.length})</span>
              <span>Click applicant to inspect uploaded files</span>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="glass-card p-12 text-center border-white/10 rounded-2xl">
                <CheckCircle2 className="w-12 h-12 text-success-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white">All Verifications Cleared</h3>
                <p className="text-white/40 text-sm mt-1">
                  There are no pending driver or hospital staff applications at this time.
                </p>
              </div>
            ) : (
              pendingUsers.map((applicant) => {
                const isSelected = selectedUser?._id === applicant._id;
                const isDriver = applicant.role === 'DRIVER';
                return (
                  <div
                    key={applicant._id}
                    onClick={() => setSelectedUser(applicant)}
                    className={`glass-card p-5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-warning-500 bg-warning-500/10 shadow-card'
                        : 'border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isDriver ? 'bg-emergency-500/20 text-emergency-400' : 'bg-medical-500/20 text-medical-400'
                          }`}
                        >
                          {isDriver ? <Ambulance className="w-5 h-5" /> : <Hospital className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-white font-bold text-base">{applicant.name}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                                isDriver
                                  ? 'bg-emergency-500/20 text-emergency-400 border-emergency-500/30'
                                  : 'bg-medical-500/20 text-medical-400 border-medical-500/30'
                              }`}
                            >
                              {applicant.role.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="text-white/40 text-xs mt-0.5 flex items-center gap-2">
                            <span>{applicant.email}</span> • <span>{applicant.phone}</span>
                          </div>
                        </div>
                      </div>

                      <ChevronRight className="w-5 h-5 text-white/30" />
                    </div>

                    {/* Meta info tags */}
                    <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap gap-2 text-xs">
                      {isDriver ? (
                        <>
                          <span className="bg-white/5 px-2 py-1 rounded text-white/70">
                            License: <strong>{applicant.profile?.licenseNumber || 'TN-69-DL-001'}</strong>
                          </span>
                          <span className="bg-white/5 px-2 py-1 rounded text-white/70">
                            Exp: <strong>{applicant.profile?.experienceYears || 3} Years</strong>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="bg-white/5 px-2 py-1 rounded text-white/70">
                            Hospital: <strong>{applicant.hospital?.name || applicant.profile?.hospitalId}</strong>
                          </span>
                          <span className="bg-white/5 px-2 py-1 rounded text-white/70">
                            Role: <strong>{applicant.profile?.staffRole || 'Doctor'}</strong>
                          </span>
                        </>
                      )}
                      <span className="bg-warning-500/10 text-warning-400 px-2 py-1 rounded ml-auto flex items-center gap-1 font-semibold">
                        <Clock className="w-3 h-3" /> PENDING REVIEW
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Verification Details Panel (Right 5 cols) */}
          <div className="lg:col-span-5">
            {selectedUser ? (
              <div className="glass-card p-6 rounded-2xl border border-warning-500/40 space-y-5 sticky top-24 shadow-card animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-warning-400 font-bold">
                      Document Verification Desk
                    </span>
                    <h3 className="text-lg font-black text-white">{selectedUser.name}</h3>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-warning-500/20 text-warning-400 border border-warning-500/30 font-bold">
                    {selectedUser.role}
                  </span>
                </div>

                {/* Contact details */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-white/40">Email:</span>
                    <span className="text-white font-mono">{selectedUser.email}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-white/40">Phone:</span>
                    <span className="text-white font-mono">{selectedUser.phone}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-white/40">Applied Date:</span>
                    <span className="text-white">{new Date(selectedUser.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {/* Role specifics */}
                <div className="p-3 bg-dark-700/60 rounded-xl space-y-1.5 text-xs">
                  {selectedUser.role === 'DRIVER' ? (
                    <>
                      <div className="font-bold text-white text-sm mb-1">Driver Profile Data</div>
                      <div className="text-white/60">DL Number: <strong className="text-white">{selectedUser.profile?.licenseNumber}</strong></div>
                      <div className="text-white/60">Organization: <strong className="text-white">{selectedUser.profile?.organization}</strong></div>
                      <div className="text-white/60">Experience: <strong className="text-white">{selectedUser.profile?.experienceYears} Years</strong></div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-white text-sm mb-1">Hospital Staff Profile Data</div>
                      <div className="text-white/60">Assigned Hospital: <strong className="text-medical-400">{selectedUser.hospital?.name || selectedUser.profile?.hospitalId}</strong></div>
                      <div className="text-white/60">Employee ID: <strong className="text-white">{selectedUser.profile?.employeeId}</strong></div>
                      <div className="text-white/60">Staff Role: <strong className="text-white">{selectedUser.profile?.staffRole}</strong></div>
                      <div className="text-white/60">Registration ID: <strong className="text-white">{selectedUser.profile?.professionalId}</strong></div>
                    </>
                  )}
                </div>

                {/* Uploaded Documents List with Preview Modal Integration */}
                <div>
                  <div className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Uploaded Document Records ({selectedUser.profile?.documents?.length || 0})
                  </div>

                  <div className="space-y-2">
                    {(selectedUser.profile?.documents || []).length === 0 ? (
                      <div className="p-3 text-center text-xs text-white/40 bg-dark-800 rounded-xl">
                        No documents attached.
                      </div>
                    ) : (
                      (selectedUser.profile?.documents || []).map((doc, idx) => (
                        <div key={idx} className="p-3 bg-dark-800/80 rounded-xl border border-white/10 flex items-center justify-between text-xs hover:border-medical-500/40 transition-colors">
                          <div className="flex items-center gap-2.5">
                            <FileCheck className="w-4 h-4 text-medical-400 flex-shrink-0" />
                            <div>
                              <div className="text-white font-semibold">{doc.docName}</div>
                              <div className="text-white/30 text-[10px] uppercase font-mono">{doc.docType}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="btn-ghost py-1 px-2.5 text-[11px] text-medical-400 hover:text-medical-300 flex items-center gap-1 border border-medical-500/30 rounded-lg"
                            >
                              <Eye className="w-3 h-3" /> View Preview
                            </button>
                            <a
                              href={getDocFullUrl(doc.docUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-white/40 hover:text-white"
                              title="Open in new tab"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-white/10 flex gap-2">
                  <button
                    onClick={() => handleApprove(selectedUser._id, selectedUser.name)}
                    className="flex-1 btn-success py-2.5 text-xs font-bold justify-center flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" /> Approve & Verify
                  </button>
                  <button
                    onClick={() => setShowRejectModal(true)}
                    className="flex-1 btn-ghost py-2.5 text-xs font-bold text-emergency-400 hover:bg-emergency-500/20 border-emergency-500/30 justify-center flex items-center gap-1.5"
                  >
                    <UserX className="w-4 h-4" /> Reject Application
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-card p-12 text-center border-dashed border-white/10 rounded-2xl sticky top-24">
                <Shield className="w-10 h-10 text-white/20 mx-auto mb-2" />
                <p className="text-white/40 text-sm">
                  Select an applicant from the list on the left to inspect their real uploaded documents and confirm approval.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MASTER USERS DIRECTORY */}
      {activeTab === 'users' && (
        <div className="glass-card rounded-2xl border border-white/10 overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="font-bold text-white text-base">All Registered Platform Users</h3>
            <span className="text-xs text-white/40">{allUsers.length} total entries</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left data-table">
              <thead>
                <tr>
                  <th>Name & Contact</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Verified At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allUsers.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="font-bold text-white">{u.name}</div>
                      <div className="text-white/40 text-xs font-mono">{u.email} • {u.phone}</div>
                    </td>
                    <td>
                      <span className="text-xs px-2 py-0.5 rounded font-mono bg-white/5 border border-white/10 text-white/80">
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold border ${
                          u.status === 'VERIFIED'
                            ? 'bg-success-500/20 text-success-400 border-success-500/30'
                            : u.status === 'PENDING'
                            ? 'bg-warning-500/20 text-warning-400 border-warning-500/30'
                            : 'bg-emergency-500/20 text-emergency-400 border-emergency-500/30'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="text-white/50 text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="text-white/50 text-xs">
                      {u.verifiedAt ? new Date(u.verifiedAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      {u.status === 'PENDING' && (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleApprove(u._id, u.name)}
                            className="text-xs px-2 py-1 bg-success-500/20 text-success-400 rounded border border-success-500/30 hover:bg-success-500/30"
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Document Interactive Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-3xl w-full glass-card p-6 rounded-2xl border border-medical-500/40 space-y-4 shadow-2xl animate-fade-in flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-medical-400" />
                <div>
                  <h3 className="font-bold text-white text-base">{previewDoc.docName}</h3>
                  <span className="text-[10px] text-white/40 uppercase font-mono">{previewDoc.docType}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={getDocFullUrl(previewDoc.docUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost py-1 px-3 text-xs text-medical-400 flex items-center gap-1 border border-medical-500/30"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Full Screen
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Viewer Frame */}
            <div className="flex-1 bg-dark-900 rounded-xl overflow-hidden min-h-[400px] border border-white/10 flex items-center justify-center">
              {previewDoc.docUrl?.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={getDocFullUrl(previewDoc.docUrl)}
                  title={previewDoc.docName}
                  className="w-full h-full min-h-[450px] border-0"
                />
              ) : (
                <img
                  src={getDocFullUrl(previewDoc.docUrl)}
                  alt={previewDoc.docName}
                  className="max-h-[450px] max-w-full object-contain rounded-lg"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                onClick={() => setPreviewDoc(null)}
                className="btn-ghost py-2 px-5 text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-card p-6 rounded-2xl border border-emergency-500/40 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3 text-emergency-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-white">Reject Applicant Application</h3>
            </div>
            <p className="text-white/60 text-xs leading-relaxed">
              Rejecting <strong className="text-white">{selectedUser.name}</strong> will block login access and record the reason below:
            </p>

            <div>
              <label className="text-xs text-white/60 mb-1 block">Reason for Rejection *</label>
              <textarea
                rows="3"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. License document unreadable or expired credentials."
                className="input-field text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 btn-ghost py-2 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                className="flex-1 bg-emergency-600 hover:bg-emergency-500 text-white font-bold py-2 text-xs rounded-xl transition-all"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
