import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testUploadAndRegister() {
  console.log('Testing Real Document Upload & Driver Registration on Port 5001...');

  // Create a temporary sample file
  const sampleFilePath = path.join(__dirname, 'test_sample.pdf');
  fs.writeFileSync(sampleFilePath, '%PDF-1.4 Sample Commercial Driver Heavy Vehicle License Copy (E2E Test File)');

  const form = new FormData();
  form.append('name', 'R. Senthil Murugan (Verified Driver)');
  form.append('email', `driver.realupload.${Date.now()}@emergency.net`);
  form.append('phone', '+91-98421-55555');
  form.append('password', 'demo1234');
  form.append('role', 'DRIVER');
  form.append('licenseNumber', 'TN-69-DL-2024-88899');
  form.append('organization', 'Kovilpatti 108 EMS Hub');
  form.append('experienceYears', '6');

  // Attach real files
  form.append('licenseProof', fs.createReadStream(sampleFilePath), {
    filename: 'heavy_commercial_license.pdf',
    contentType: 'application/pdf',
  });
  form.append('identityProof', fs.createReadStream(sampleFilePath), {
    filename: 'aadhaar_identity_card.pdf',
    contentType: 'application/pdf',
  });

  try {
    const res = await axios.post('http://localhost:5001/api/auth/register', form, {
      headers: form.getHeaders(),
    });

    console.log('✅ Real Document Upload + Driver Registration Succeeded!');
    console.log('Response Status:', res.data.status);
    console.log('Response Message:', res.data.message);

    // Clean up sample file
    if (fs.existsSync(sampleFilePath)) fs.unlinkSync(sampleFilePath);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during document upload test:', err.response?.data || err.message);
    if (fs.existsSync(sampleFilePath)) fs.unlinkSync(sampleFilePath);
    process.exit(1);
  }
}

testUploadAndRegister();
