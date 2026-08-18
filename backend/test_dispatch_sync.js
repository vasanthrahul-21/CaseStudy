import axios from 'axios';

const BASE_URL = 'http://localhost:5001/api';

async function testDispatchSync() {
  console.log('Testing End-to-End Dispatch to Driver Sync...');

  // 1. Login as Dispatcher
  const dispRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'dispatcher@emergency.net',
    password: 'demo1234',
  });
  const dispatcherToken = dispRes.data.token;
  console.log('✅ Dispatcher Logged In');

  // 2. Login as Driver
  const driverRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'driver@emergency.net',
    password: 'demo1234',
  });
  const driverToken = driverRes.data.token;
  console.log('✅ Driver Logged In (Driver ID: driver@emergency.net)');

  // 3. Driver goes Online
  const onlineRes = await axios.patch(
    `${BASE_URL}/driver/online`,
    {},
    { headers: { Authorization: `Bearer ${driverToken}` } }
  );
  const driverAmbulanceId = onlineRes.data.ambulance.ambulanceId;
  console.log(`✅ Driver Ambulance is ONLINE: ${driverAmbulanceId} (${onlineRes.data.ambulance.name})`);

  // 4. Create public SOS emergency
  const emgRes = await axios.post(`${BASE_URL}/emergency/create`, {
    patientName: 'Meenakshi Sundaram',
    patientPhone: '+91-98421-12345',
    patientAge: 52,
    patientGender: 'female',
    emergencyType: 'cardiac',
    severity: 'CRITICAL',
    description: 'Sudden chest discomfort and breathing shortness',
    location: {
      lat: 9.1760,
      lng: 77.8720,
      address: 'Main Bazaar, Kovilpatti',
    },
  });
  const emergencyId = emgRes.data.emergency.emergencyId;
  console.log(`✅ Emergency SOS Created: ${emergencyId}`);

  // 5. Dispatcher assigns this specific driver's ambulance from database
  const assignRes = await axios.post(
    `${BASE_URL}/dispatcher/assign`,
    {
      emergencyId,
      ambulanceId: driverAmbulanceId,
      hospitalId: 'hosp-kvp-001',
      overrideReason: 'Manual database ambulance selection',
    },
    { headers: { Authorization: `Bearer ${dispatcherToken}` } }
  );
  console.log(`✅ Dispatcher assigned Ambulance ${driverAmbulanceId} to Emergency ${emergencyId}`);

  // 6. Driver checks active assigned emergency
  const assignedRes = await axios.get(`${BASE_URL}/driver/assigned-emergency`, {
    headers: { Authorization: `Bearer ${driverToken}` },
  });
  if (assignedRes.data?.emergency?.emergencyId === emergencyId) {
    console.log(`✅ Driver Dashboard successfully received assigned emergency: ${assignedRes.data.emergency.emergencyId}`);
  } else {
    throw new Error('Driver assigned emergency does not match dispatched emergency');
  }

  // 7. Driver accepts emergency
  const acceptRes = await axios.patch(
    `${BASE_URL}/driver/emergency/${emergencyId}/accept`,
    {},
    { headers: { Authorization: `Bearer ${driverToken}` } }
  );
  console.log(`✅ Driver Accepted Emergency. Status: ${acceptRes.data.emergency.status}`);

  console.log('\n🎉 ALL DISPATCH TO DRIVER SYNCHRONIZATION TESTS PASSED 100%!');
  process.exit(0);
}

testDispatchSync().catch((err) => {
  console.error('❌ Test failed:', err.response?.data || err.message);
  process.exit(1);
});
