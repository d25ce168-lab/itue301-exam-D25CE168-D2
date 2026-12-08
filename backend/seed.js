require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Doctor.deleteMany({});
  await User.deleteMany({ email: 'doctor@medislot.test' });
  const doctors = await Doctor.insertMany([
    { name: 'Dr. Aisha Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
    { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Mira Patel', specialization: 'Pediatrics', consultationFee: 650, isAvailable: false }
  ]);
  await User.create({ name: 'MediSlot Doctor', email: 'doctor@medislot.test', password: await bcrypt.hash('Doctor@123', 10), phone: '9999999999', role: 'doctor', doctorId: doctors[0]._id });
  console.log('Seed complete. Doctor login: doctor@medislot.test / Doctor@123');
  await mongoose.disconnect();
}

seed().catch(error => { console.error(error); process.exitCode = 1; });
