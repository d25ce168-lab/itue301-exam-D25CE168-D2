require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { Appointment } = require('../models/Appointment');

const dbName = `medislot_doctor_test_${randomBytes(8).toString('hex')}`;
let server, base, doctors, patient, tokens, visits;
async function request(path, method = 'GET', data, token) {
  const response = await fetch(`${base}${path}`, { method, headers: {
    'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {})
  }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return { status: response.status, body: await response.json() };
}
async function appointment(doctorId, timeSlot, status = 'booked') {
  return Appointment.create({ appointmentNo: `TEST${randomBytes(8).toString('hex')}`, doctorId,
    patientId: patient._id, date: '2030-01-15T00:00:00.000Z', timeSlot, visitType: 'video', fee: 400, status });
}

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName });
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  doctors = await Doctor.create([
    { name: 'Doctor A', specialization: 'General Medicine', consultationFee: 500 },
    { name: 'Doctor B', specialization: 'Cardiology', consultationFee: 800 },
    { name: 'Doctor C', specialization: 'Dermatology', consultationFee: 600, isAvailable: false }
  ]);
  const password = await bcrypt.hash('FixturePassword!123', 10);
  const users = await User.create([
    ...doctors.map((d, i) => ({ name: d.name, email: `doc${i}@medislot.test`, password, role: 'doctor', doctorId: d._id })),
    { name: 'Unlinked Doctor', email: 'unlinked@medislot.test', password, role: 'doctor' },
    { name: 'Deleted Profile', email: 'missing@medislot.test', password, role: 'doctor', doctorId: new mongoose.Types.ObjectId() },
    { name: 'Patient Example', email: 'patient@medislot.test', password, phone: '9999999999' }
  ]);
  patient = users[5];
  visits = await Promise.all([appointment(doctors[0]._id, '09:00'), appointment(doctors[1]._id, '09:00'),
    appointment(doctors[0]._id, '09:30', 'cancelled'), appointment(doctors[0]._id, '10:00', 'completed')]);
  const app = express(); app.use(express.json());
  app.use('/auth', require('../routes/auth'));
  app.use('/doctors', require('../routes/doctors'));
  app.use('/appointments', require('../routes/appointments'));
  app.use(require('../middleware/errorHandler'));
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  tokens = [];
  for (const user of users) {
    const login = await request('/auth/login', 'POST', { email: user.email, password: 'FixturePassword!123' });
    assert.equal(login.status, 200); assert.equal(login.body.user.password, undefined);
    tokens.push(login.body.token);
  }
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName && /^medislot_doctor_test_[a-f0-9]{16}$/.test(dbName)) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test('doctor list rejects anonymous and patient requests', async () => {
  assert.equal((await request('/appointments/doctor')).status, 401);
  assert.equal((await request('/appointments/doctor', 'GET', undefined, tokens[5])).status, 403);
});

test('unlinked and missing profiles fail closed', async () => {
  for (const token of [tokens[3], tokens[4]]) {
    assert.equal((await request('/appointments/doctor', 'GET', undefined, token)).status, 403);
    assert.equal((await request(`/appointments/${visits[0]._id}/status`, 'PATCH', { status: 'checked-in' }, token)).status, 403);
  }
});

test('each doctor sees only their appointments, regardless of query parameters', async () => {
  const a = await request(`/appointments/doctor?doctorId=${doctors[1]._id}`, 'GET', undefined, tokens[0]);
  assert.equal(a.status, 200); assert.equal(a.body.doctor._id, String(doctors[0]._id));
  assert.equal(a.body.data.length, 3);
  assert.ok(a.body.data.every(v => v.doctorId === String(doctors[0]._id)));
  const b = await request('/appointments/doctor', 'GET', undefined, tokens[1]);
  assert.equal(b.body.data.length, 1); assert.equal(b.body.data[0]._id, String(visits[1]._id));
  assert.equal(a.body.data[0].patientId.name, 'Patient Example');
  assert.equal(a.body.data[0].patientId.phone, '9999999999');
  assert.equal(a.body.data[0].patientId.password, undefined);
  assert.equal(a.body.data[0].patientId.email, undefined);
});

test('unavailable doctor may log in and see an empty appointment list', async () => {
  const r = await request('/appointments/doctor', 'GET', undefined, tokens[2]);
  assert.equal(r.status, 200); assert.equal(r.body.doctor.isAvailable, false); assert.deepEqual(r.body.data, []);
});

test('foreign appointment updates are forbidden even with a forged doctorId body', async () => {
  const r = await request(`/appointments/${visits[0]._id}/status`, 'PATCH', { status: 'checked-in', doctorId: doctors[0]._id }, tokens[1]);
  assert.equal(r.status, 403);
  assert.equal((await Appointment.findById(visits[0]._id)).status, 'booked');
});

test('own appointment moves through all three forward transitions, with patient details retained', async () => {
  for (const status of ['checked-in', 'in-consultation', 'completed']) {
    const r = await request(`/appointments/${visits[0]._id}/status`, 'PATCH', { status }, tokens[0]);
    assert.equal(r.status, 200); assert.equal(r.body.data.status, status);
    assert.equal(r.body.data.patientId.name, 'Patient Example');
  }
});

test('skipped, backward, missing and invalid status changes return 400', async () => {
  const path = `/appointments/${visits[1]._id}/status`;
  assert.equal((await request(path, 'PATCH', { status: 'completed' }, tokens[1])).status, 400);
  assert.equal((await request(path, 'PATCH', {}, tokens[1])).status, 400);
  assert.equal((await request(path, 'PATCH', { status: 'invented' }, tokens[1])).status, 400);
  assert.equal((await request(path, 'PATCH', { status: 'checked-in' }, tokens[1])).status, 200);
  assert.equal((await request(path, 'PATCH', { status: 'booked' }, tokens[1])).status, 400);
});

test('completed and cancelled appointments cannot advance', async () => {
  for (const visit of [visits[2], visits[3]]) {
    assert.equal((await request(`/appointments/${visit._id}/status`, 'PATCH', { status: 'checked-in' }, tokens[0])).status, 400);
  }
});

test('invalid and missing appointment identifiers return 400 and 404', async () => {
  assert.equal((await request('/appointments/not-an-id/status', 'PATCH', { status: 'checked-in' }, tokens[0])).status, 400);
  assert.equal((await request(`/appointments/${new mongoose.Types.ObjectId()}/status`, 'PATCH', { status: 'checked-in' }, tokens[0])).status, 404);
});

test('patients cannot update appointment status', async () => {
  assert.equal((await request(`/appointments/${visits[0]._id}/status`, 'PATCH', { status: 'completed' }, tokens[5])).status, 403);
});

test('a doctor may change only their own availability and invalidates the cache', async () => {
  const list = await request('/doctors');
  assert.equal((await request(`/doctors/${doctors[1]._id}`, 'PATCH', undefined, tokens[0])).status, 403);
  const updated = await request(`/doctors/${doctors[0]._id}`, 'PATCH', undefined, tokens[0]);
  assert.equal(updated.status, 200); assert.equal(updated.body.data.isAvailable, false);
  const fresh = await request('/doctors');
  assert.equal(fresh.body.data.find(d => d._id === String(doctors[0]._id)).isAvailable, false);
  await request(`/doctors/${doctors[0]._id}`, 'PATCH', undefined, tokens[0]);
});

test('concurrent status updates produce a single successful change', async () => {
  const visit = await appointment(doctors[0]._id, '10:30');
  const responses = await Promise.all([0, 1].map(() => request(`/appointments/${visit._id}/status`, 'PATCH', { status: 'checked-in' }, tokens[0])));
  assert.equal(responses.filter(r => r.status === 200).length, 1);
  assert.ok(responses.every(r => [200, 400, 409].includes(r.status)));
  assert.equal((await Appointment.findById(visit._id)).status, 'checked-in');
});

test('cancellation cannot overwrite a simultaneous doctor check-in', async () => {
  const visit = await appointment(doctors[0]._id, '11:00');
  const responses = await Promise.all([
    request(`/appointments/${visit._id}/status`, 'PATCH', { status: 'checked-in' }, tokens[0]),
    request(`/appointments/${visit._id}/cancel`, 'PATCH', undefined, tokens[5])
  ]);
  assert.equal(responses.filter(r => r.status === 200).length, 1);
  assert.ok(responses.every(r => [200, 400, 409].includes(r.status)));
  assert.ok(['checked-in', 'cancelled'].includes((await Appointment.findById(visit._id)).status));
});

test('patient booking appears only for the assigned doctor and cancellation preserves doctor name', async () => {
  const booked = await request('/appointments', 'POST', { doctorId: doctors[0]._id, date: '2030-01-16', timeSlot: '12:00', visitType: 'video', fee: 1 }, tokens[5]);
  assert.equal(booked.status, 201); assert.equal(booked.body.data.fee, 400);
  const a = await request('/appointments/doctor', 'GET', undefined, tokens[0]);
  const b = await request('/appointments/doctor', 'GET', undefined, tokens[1]);
  assert.ok(a.body.data.some(v => v._id === booked.body.data._id));
  assert.ok(b.body.data.every(v => v._id !== booked.body.data._id));
  const cancelled = await request(`/appointments/${booked.body.data._id}/cancel`, 'PATCH', undefined, tokens[5]);
  assert.equal(cancelled.status, 200); assert.equal(cancelled.body.data.doctorId.name, 'Doctor A');
});
