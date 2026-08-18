# MongoDB Migration Tasks

## Phase 1 — Backend Foundation
- [x] Create backend/package.json
- [x] Create backend/server.js (Express + Socket.IO)
- [x] Create backend/config/db.js (MongoDB connection)
- [x] Create backend/middleware/auth.js (JWT)
- [x] Create backend/middleware/rbac.js (role check)
- [x] Create backend/models/User.js
- [x] Create backend/models/Ambulance.js
- [x] Create backend/models/Hospital.js
- [x] Create backend/models/Emergency.js
- [x] Create backend/models/Dispatch.js
- [x] Create backend/models/DriverProfile.js
- [x] Create backend/models/HospitalStaff.js

## Phase 2 — Backend Routes & Services
- [x] Create backend/routes/auth.js
- [x] Create backend/routes/admin.js
- [x] Create backend/routes/driver.js
- [x] Create backend/routes/hospital.js
- [x] Create backend/routes/dispatcher.js
- [x] Create backend/routes/emergency.js
- [x] Create backend/services/dispatchEngine.js
- [x] Create backend/services/socketService.js
- [x] Create backend/seed.js (seed MongoDB data)
- [x] Install backend npm packages
- [x] Run seed data (10 Ambulances, 10 Hospitals, default 5 role users)

## Phase 3 — Frontend Rewrite
- [x] Create src/api/axios.js
- [x] Rewrite src/context/AuthContext.jsx (JWT)
- [x] Create src/hooks/useSocket.js
- [x] Rewrite src/pages/Login.jsx (5 roles + pending verification demo)
- [x] Create src/pages/Register.jsx (multi-role with document upload)
- [x] Create src/pages/PendingApproval.jsx (awaiting verification screen)
- [x] Create src/pages/SuperAdminDashboard.jsx (verification desk + analytics)
- [x] Create src/pages/DriverDashboard.jsx (online/offline + GPS stream + trip progression)
- [x] Rewrite src/pages/DispatcherDashboard.jsx (REST API + Socket.IO + AI dispatch recommendations)
- [x] Rewrite src/pages/HospitalDashboard.jsx (live ICU/bed management + incoming patient pipeline)
- [x] Rewrite src/pages/LiveTracking.jsx (Socket.IO real-time location stream)
- [x] Rewrite src/pages/EmergencyRequest.jsx (REST API SOS create)
- [x] Rewrite src/components/MapComponent.jsx (clean Google Maps rendering)
- [x] Rewrite src/components/Navbar.jsx (adaptive 5-role navigation)
- [x] Rewrite src/App.jsx (new routes + role guards)
- [x] Install frontend npm packages (axios, socket.io-client)
- [x] Update .env

## Phase 4 — Verification
- [x] npm run build (0 errors)
- [x] Backend running on port 5000 with MongoDB Atlas
- [x] Seed data confirmed in MongoDB
