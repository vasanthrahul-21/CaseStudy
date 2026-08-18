import axios from 'axios';

const BASE_URL = 'http://localhost:5001/api';

async function runE2EVerification() {
  console.log('=====================================================');
  console.log('🚑 STARTING END-TO-END AUTOMATED VERIFICATION SUITE');
  console.log('=====================================================\n');

  let passedTests = 0;
  let totalTests = 15;

  const logPass = (num, msg) => {
    console.log(`✅ [Step ${num}/${totalTests} PASSED] ${msg}`);
    passedTests++;
  };

  const logFail = (num, msg, err) => {
    console.error(`❌ [Step ${num}/${totalTests} FAILED] ${msg}`, err?.response?.data || err?.message || err);
    process.exit(1);
  };

  // 1. Health Check
  try {
    const res = await axios.get(`${BASE_URL}/health`);
    if (res.data.status === 'OK') {
      logPass(1, `Backend API Health Check OK (${res.data.service})`);
    } else {
      throw new Error('Health check failed');
    }
  } catch (err) {
    logFail(1, 'Health check error', err);
  }

  // 2. Register New Driver (Assert status is PENDING)
  const testDriverEmail = `e2e.driver.${Date.now()}@emergency.net`;
  let testDriverId = null;
  try {
    const res = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'E2E Test Driver Murugan',
      email: testDriverEmail,
      phone: '+91-98421-77777',
      password: 'password123',
      role: 'DRIVER',
      licenseNumber: 'TN-69-E2E-99999',
      organization: 'Tamil Nadu 108 Emergency EMS',
      experienceYears: 5,
    });
    testDriverId = res.data._id;
    if (res.data.status === 'PENDING') {
      logPass(2, `Driver registered successfully with status: PENDING (${testDriverEmail})`);
    } else {
      throw new Error(`Expected status PENDING but got ${res.data.status}`);
    }
  } catch (err) {
    logFail(2, 'Driver registration error', err);
  }

  // 3. Attempt Login as Unverified Driver (Assert 403 Forbidden PENDING)
  try {
    await axios.post(`${BASE_URL}/auth/login`, {
      email: testDriverEmail,
      password: 'password123',
    });
    logFail(3, 'Security breach: Unverified driver was allowed to login!');
  } catch (err) {
    if (err.response?.status === 403 && err.response?.data?.status === 'PENDING') {
      logPass(3, `Security RBAC Verified: Unverified driver was blocked from logging in with HTTP 403 PENDING`);
    } else {
      logFail(3, 'Unexpected error on pending login test', err);
    }
  }

  // 4. Login as Super Admin
  let adminToken = null;
  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@emergency.net',
      password: 'demo1234',
    });
    adminToken = res.data.token;
    if (res.data.role === 'ADMIN' && adminToken) {
      logPass(4, `Super Admin authenticated successfully (JWT Token issued)`);
    } else {
      throw new Error('Admin login failed');
    }
  } catch (err) {
    logFail(4, 'Admin login error', err);
  }

  // 5. Admin fetches Pending Users Queue
  try {
    const res = await axios.get(`${BASE_URL}/admin/pending-users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const found = res.data.find((u) => u.email === testDriverEmail);
    if (found) {
      logPass(5, `Super Admin retrieved pending queue: Found applicant ${found.name} (${found.role})`);
    } else {
      throw new Error('Newly registered driver not found in pending list');
    }
  } catch (err) {
    logFail(5, 'Pending users fetch error', err);
  }

  // 6. Super Admin Approves the Driver
  try {
    const res = await axios.patch(
      `${BASE_URL}/admin/users/${testDriverId}/approve`,
      {},
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    if (res.data.user.status === 'VERIFIED') {
      logPass(6, `Super Admin approved applicant: Status changed to VERIFIED`);
    } else {
      throw new Error('Approval status mismatch');
    }
  } catch (err) {
    logFail(6, 'Admin approval error', err);
  }

  // 7. Newly Approved Driver Logs in
  let driverToken = null;
  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: testDriverEmail,
      password: 'password123',
    });
    driverToken = res.data.token;
    if (res.data.status === 'VERIFIED' && driverToken) {
      logPass(7, `Approved driver logged in successfully (Status: VERIFIED, Role: DRIVER)`);
    } else {
      throw new Error('Approved driver login failed');
    }
  } catch (err) {
    logFail(7, 'Approved driver login error', err);
  }

  // 8. Driver goes ONLINE and sends GPS Telemetry
  try {
    const onlineRes = await axios.patch(
      `${BASE_URL}/driver/online`,
      {},
      { headers: { Authorization: `Bearer ${driverToken}` } }
    );
    const gpsRes = await axios.post(
      `${BASE_URL}/driver/location`,
      { lat: 9.1730, lng: 77.8690, speed: 45, heading: 90 },
      { headers: { Authorization: `Bearer ${driverToken}` } }
    );
    if (onlineRes.data.ambulance.online && gpsRes.data.success) {
      logPass(8, `Driver set to ONLINE/AVAILABLE and streamed GPS (lat: 9.1730, lng: 77.8690)`);
    } else {
      throw new Error('Driver online/gps failed');
    }
  } catch (err) {
    logFail(8, 'Driver telemetry error', err);
  }

  // 9. Patient creates Emergency SOS
  let emergencyId = null;
  try {
    const res = await axios.post(`${BASE_URL}/emergency/create`, {
      patientName: 'Karthik Raja',
      patientPhone: '+91-98765-11111',
      patientAge: 48,
      patientGender: 'male',
      emergencyType: 'cardiac',
      severity: 'CRITICAL',
      description: 'Acute chest pain and breathing difficulty',
      location: {
        lat: 9.1750,
        lng: 77.8710,
        address: 'Gandhi Nagar, Kovilpatti',
      },
    });
    emergencyId = res.data.emergency.emergencyId;
    if (emergencyId && res.data.recommendedAmbulance) {
      logPass(9, `Emergency SOS created: ${emergencyId} (AI recommended nearest: ${res.data.recommendedAmbulance.name}, ETA: ${res.data.ambulanceEtaMinutes}m)`);
    } else {
      throw new Error('Emergency creation failed');
    }
  } catch (err) {
    logFail(9, 'Emergency creation error', err);
  }

  // 10. Dispatcher Logs in and Dispatches Ambulance
  let dispatcherToken = null;
  try {
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'dispatcher@emergency.net',
      password: 'demo1234',
    });
    dispatcherToken = loginRes.data.token;

    const recommendRes = await axios.post(
      `${BASE_URL}/dispatcher/recommend`,
      { emergencyId },
      { headers: { Authorization: `Bearer ${dispatcherToken}` } }
    );

    const assignRes = await axios.post(
      `${BASE_URL}/dispatcher/assign`,
      {
        emergencyId,
        ambulanceId: recommendRes.data.recommendedAmbulance.ambulanceId,
        hospitalId: recommendRes.data.recommendedHospital.hospitalId,
      },
      { headers: { Authorization: `Bearer ${dispatcherToken}` } }
    );

    if (assignRes.data.emergency.status === 'DISPATCHED') {
      logPass(10, `Dispatcher assigned Ambulance ${assignRes.data.ambulance.ambulanceId} & Hospital ${assignRes.data.emergency.hospitalId}`);
    } else {
      throw new Error('Dispatch assignment failed');
    }
  } catch (err) {
    logFail(10, 'Dispatcher assignment error', err);
  }

  // 11. Driver Accepts Dispatched Emergency
  try {
    const driverRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'driver@emergency.net',
      password: 'demo1234',
    });
    const activeDriverToken = driverRes.data.token;

    const acceptRes = await axios.patch(
      `${BASE_URL}/driver/emergency/${emergencyId}/accept`,
      {},
      { headers: { Authorization: `Bearer ${activeDriverToken}` } }
    );

    if (acceptRes.data.emergency.status === 'EN_ROUTE_TO_PATIENT') {
      logPass(11, `Ambulance Driver accepted emergency: Status $\to$ EN_ROUTE_TO_PATIENT`);
    } else {
      throw new Error('Driver accept failed');
    }
  } catch (err) {
    logFail(11, 'Driver accept error', err);
  }

  // 12. Driver executes Trip Workflow: Arrived at Patient -> Patient Picked Up -> Arrived at Hospital
  try {
    const driverRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'driver@emergency.net',
      password: 'demo1234',
    });
    const activeDriverToken = driverRes.data.token;

    await axios.patch(
      `${BASE_URL}/driver/emergency/${emergencyId}/status`,
      { nextStatus: 'ARRIVED_AT_PATIENT', note: 'Ambulance reached patient location' },
      { headers: { Authorization: `Bearer ${activeDriverToken}` } }
    );

    await axios.patch(
      `${BASE_URL}/driver/emergency/${emergencyId}/status`,
      { nextStatus: 'PATIENT_PICKED_UP', note: 'Patient secured on board. Heading to emergency hospital' },
      { headers: { Authorization: `Bearer ${activeDriverToken}` } }
    );

    const arrivedRes = await axios.patch(
      `${BASE_URL}/driver/emergency/${emergencyId}/status`,
      { nextStatus: 'ARRIVED_AT_HOSPITAL', note: 'Ambulance reached hospital emergency bay' },
      { headers: { Authorization: `Bearer ${activeDriverToken}` } }
    );

    if (arrivedRes.data.emergency.status === 'ARRIVED_AT_HOSPITAL') {
      logPass(12, `Driver trip pipeline executed: ARRIVED_AT_PATIENT $\to$ PATIENT_PICKED_UP $\to$ ARRIVED_AT_HOSPITAL`);
    } else {
      throw new Error('Trip workflow status mismatch');
    }
  } catch (err) {
    logFail(12, 'Driver trip workflow error', err);
  }

  // 13. Hospital Staff Receives & Admits Patient, Updates Resources
  try {
    const hospLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'hospital@emergency.net',
      password: 'demo1234',
    });
    const staffToken = hospLogin.data.token;

    // Accept & Reserve Bed
    await axios.patch(
      `${BASE_URL}/hospital/emergency/${emergencyId}/accept`,
      {},
      { headers: { Authorization: `Bearer ${staffToken}` } }
    );

    // Update Clinical Status: UNDER_TREATMENT -> ADMITTED_ICU -> DISCHARGED
    await axios.patch(
      `${BASE_URL}/hospital/patient/${emergencyId}/status`,
      { nextStatus: 'UNDER_TREATMENT', note: 'Patient in ER resuscitation room' },
      { headers: { Authorization: `Bearer ${staffToken}` } }
    );

    await axios.patch(
      `${BASE_URL}/hospital/patient/${emergencyId}/status`,
      { nextStatus: 'ADMITTED_ICU', note: 'Patient admitted to Cardiac ICU' },
      { headers: { Authorization: `Bearer ${staffToken}` } }
    );

    const dischargeRes = await axios.patch(
      `${BASE_URL}/hospital/patient/${emergencyId}/status`,
      { nextStatus: 'DISCHARGED', note: 'Patient successfully treated and discharged' },
      { headers: { Authorization: `Bearer ${staffToken}` } }
    );

    if (dischargeRes.data.emergency.status === 'DISCHARGED') {
      logPass(13, `Hospital Staff clinical pipeline: ACCEPTED $\to$ UNDER_TREATMENT $\to$ ADMITTED_ICU $\to$ DISCHARGED`);
    } else {
      throw new Error('Hospital staff status mismatch');
    }
  } catch (err) {
    logFail(13, 'Hospital staff workflow error', err);
  }

  // 14. Driver completes trip and becomes Available
  try {
    const driverRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'driver@emergency.net',
      password: 'demo1234',
    });
    const activeDriverToken = driverRes.data.token;

    const completeRes = await axios.patch(
      `${BASE_URL}/driver/emergency/${emergencyId}/status`,
      { nextStatus: 'COMPLETED', note: 'Trip concluded, ambulance ready for next emergency' },
      { headers: { Authorization: `Bearer ${activeDriverToken}` } }
    );

    if (completeRes.data.ambulance.status === 'AVAILABLE') {
      logPass(14, `Trip COMPLETED: Ambulance reset to status AVAILABLE for subsequent emergencies`);
    } else {
      throw new Error('Ambulance status not reset to AVAILABLE');
    }
  } catch (err) {
    logFail(14, 'Trip completion error', err);
  }

  // 15. Verify Public Live Tracking Endpoint
  try {
    const trackRes = await axios.get(`${BASE_URL}/emergency/${emergencyId}/track`);
    if (trackRes.data.emergency && trackRes.data.emergency.timeline.length > 0) {
      logPass(15, `Public Tracking API verified: Complete audit timeline (${trackRes.data.emergency.timeline.length} events logged)`);
    } else {
      throw new Error('Tracking timeline empty');
    }
  } catch (err) {
    logFail(15, 'Public tracking verification error', err);
  }

  console.log('\n=====================================================');
  console.log(`🎉 ALL ${passedTests}/${totalTests} E2E MODULE TESTS PASSED WITH 100% SUCCESS!`);
  console.log('=====================================================');
  process.exit(0);
}

runE2EVerification();
