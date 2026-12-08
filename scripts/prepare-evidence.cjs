const { writeFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const backendRequire = createRequire(require('node:path').resolve('backend/package.json'));
const mongoose = backendRequire('mongoose');
const bcrypt = backendRequire('bcrypt');
backendRequire('dotenv').config({ path: 'backend/.env', quiet: true });
const User = require('../backend/models/User');
const base = 'http://127.0.0.1:5001/api/v1';
const patient = { name: 'Report Patient', email: 'report.patient@medislot.test', password: 'Report@123', phone: '9876543210' };
async function req(path, method='GET', body, token) {
  const r = await fetch(base+path,{ method, headers:{ 'Content-Type':'application/json', ...(token ? {Authorization:`Bearer ${token}`} : {}) }, ...(body ? {body:JSON.stringify(body)} : {}) });
  return { status:r.status, body:await r.json(), cache:r.headers.get('x-cache') };
}
(async()=>{
  const reg=await req('/auth/register','POST',patient); assert.ok([201,409].includes(reg.status));
  const login=await req('/auth/login','POST',patient); assert.equal(login.status,200);
  const doctors=await req('/doctors'); const doctor=doctors.body.data.find(d=>d.isAvailable); assert.ok(doctor);
  await mongoose.connect(process.env.MONGO_URI);
  await User.updateOne({email:'report.doctor@medislot.test'},{$set:{doctorId:doctor._id},$setOnInsert:{name:'Report Doctor',password:await bcrypt.hash('Doctor@123',10),phone:'9876543211',role:'doctor'}},{upsert:true});
  await mongoose.disconnect();
  const doctorLogin=await req('/auth/login','POST',{email:'report.doctor@medislot.test',password:'Doctor@123'}); assert.equal(doctorLogin.status,200);
  const mine=await req('/appointments/my','GET',null,login.body.token);
  const date=new Date(); date.setUTCDate(date.getUTCDate()+7); const day=date.toISOString().slice(0,10);
  if(!mine.body.data.length) {
    for(const [i,slot] of ['09:00','09:30','10:00','10:30','11:00'].entries()) {
      const booking=await req('/appointments','POST',{doctorId:doctor._id,date:day,timeSlot:slot,visitType:i%2?'video':'in-person'},login.body.token);
      assert.equal(booking.status,201);
      const id=booking.body.data._id;
      if(i===4) { assert.equal((await req(`/appointments/${id}/cancel`,'PATCH',null,login.body.token)).status,200); }
      else for(const status of ['checked-in','in-consultation','completed'].slice(0,i)) assert.equal((await req(`/appointments/${id}/status`,'PATCH',{status},doctorLogin.body.token)).status,200);
    }
  }
  const request=(name,method,path,body,auth,tests=[])=>({name,event:tests.length?[{listen:'test',script:{type:'text/javascript',exec:tests}}]:[],request:{method,header:[{key:'Content-Type',value:'application/json'}],...(auth?{auth:{type:'bearer',bearer:[{key:'token',value:`{{${auth}}}`,type:'string'}]}}:{}),...(body?{body:{mode:'raw',raw:JSON.stringify(body,null,2),options:{raw:{language:'json'}}}}:{}),url:`{{baseUrl}}${path}`}});
  const booking={doctorId:doctor._id,date:day,timeSlot:'12:30',visitType:'video',fee:1};
  const collection={info:{name:'MediSlot - Set B Evidence',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},variable:[{key:'baseUrl',value:base},{key:'patientToken',value:''},{key:'doctorToken',value:''}],item:[
    request('01 Patient login','POST','/auth/login',{email:patient.email,password:patient.password},null,["pm.collectionVariables.set('patientToken', pm.response.json().token);", "pm.test('Login 200', () => pm.response.to.have.status(200));"]),
    request('02 Book video appointment - 201','POST','/appointments',booking,'patientToken'),
    request('03 Double booking - 409','POST','/appointments',booking,'patientToken'),
    request('04 Doctors - MISS or HIT','GET','/doctors'),
    request('05 Doctor login','POST','/auth/login',{email:'report.doctor@medislot.test',password:'Doctor@123'},null,["pm.collectionVariables.set('doctorToken', pm.response.json().token);"]),
    request('06 Toggle availability - invalidate cache','PATCH',`/doctors/${doctor._id}`,null,'doctorToken'),
    request('07 Invalid appointment id - 400','POST','/appointments',{...booking,doctorId:'invalid'},'patientToken')
  ]};
  writeFileSync('evidence/MediSlot.postman_collection.json',JSON.stringify(collection,null,2)+'\n');
  writeFileSync('tmp/evidence-session.json',JSON.stringify({patient,token:login.body.token,doctorToken:doctorLogin.body.token,doctor,day}));
  console.log('Prepared synthetic report patient, 5 appointment states, and token-free Postman collection.');
})().catch(e=>{console.error(e);process.exitCode=1;});
