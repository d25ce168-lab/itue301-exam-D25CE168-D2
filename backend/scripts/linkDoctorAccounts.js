require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function link() {
  await mongoose.connect(process.env.MONGO_URI);
  const users = await User.find({ role: 'doctor', doctorId: null });
  for (const user of users) {
    const matches = await Doctor.find({ name: user.name });
    if (matches.length !== 1) { console.log(`Not linked: ${user.email} (no unique exact-name profile)`); continue; }
    await User.updateOne({ _id: user._id, doctorId: null }, { $set: { doctorId: matches[0]._id } });
    console.log(`Linked: ${user.email} -> ${matches[0].name}`);
  }
}

link().catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
