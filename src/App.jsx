import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Components
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import DriverDashboard from './pages/DriverDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import DispatcherDashboard from './pages/DispatcherDashboard';
import FleetManagement from './pages/FleetManagement';
import EmergencyRequest from './pages/EmergencyRequest';
import LiveTracking from './pages/LiveTracking';
import ArchitectureDocs from './pages/ArchitectureDocs';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-dark-900 text-white flex flex-col font-sans selection:bg-medical-500 selection:text-white">
          <Navbar />

          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/pending-approval" element={<PendingApproval />} />
              <Route path="/emergency" element={<EmergencyRequest />} />
              <Route path="/track/:emergencyId" element={<LiveTracking />} />
              <Route path="/architecture" element={<ArchitectureDocs />} />

              {/* Role Protected Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/dispatcher"
                element={
                  <ProtectedRoute allowedRoles={['DISPATCHER', 'ADMIN']}>
                    <DispatcherDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/driver"
                element={
                  <ProtectedRoute allowedRoles={['DRIVER', 'ADMIN']}>
                    <DriverDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/hospital"
                element={
                  <ProtectedRoute allowedRoles={['HOSPITAL_STAFF', 'ADMIN']}>
                    <HospitalDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/fleet"
                element={
                  <ProtectedRoute allowedRoles={['DISPATCHER', 'ADMIN']}>
                    <FleetManagement />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#0f1629',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                fontSize: '13px',
              },
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}
