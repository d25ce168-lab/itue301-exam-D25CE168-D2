const fs = require('node:fs');
const assert = require('node:assert/strict');
const newman = require('../tmp/evidence-tools/node_modules/newman');
const session = JSON.parse(fs.readFileSync('tmp/evidence-session.json'));
const collection = JSON.parse(fs.readFileSync('evidence/MediSlot.postman_collection.json'));
const evidence = { capturedAt:new Date().toISOString(), tool:`Newman ${require('../tmp/evidence-tools/node_modules/newman/package.json').version} (Postman collection runner)`, executions:[] };
function run(collection) { return new Promise((resolve,reject)=>newman.run({collection,reporters:['cli'],timeoutRequest:10000},(error,summary)=>error?reject(error):resolve(summary))); }
function summarize(summary) {
  for(const e of summary.run.executions) {
    const path=e.request.url.toString();
    evidence.executions.push({name:e.item.name,method:e.request.method,url:path,status:e.response.code,statusText:e.response.status,timeMs:e.response.responseTime,headers:e.response.headers.toObject(),body:path.endsWith('/auth/login')?{message:'Login successful; token omitted from evidence'}:JSON.parse(e.response.stream.toString())});
  }
}
(async()=>{
  // Warm both HTTP connections and the database before paired cache measurements.
  const headers={Authorization:`Bearer ${session.doctorToken}`};
  const restore = async()=>{
    const r=await fetch('http://127.0.0.1:5001/api/v1/doctors');
    const d=(await r.json()).data.find(d=>d._id===session.doctor._id);
    if(d.isAvailable!==session.doctor.isAvailable) await fetch(`http://127.0.0.1:5001/api/v1/doctors/${d._id}`,{method:'PATCH',headers});
  };
  try {
    const existing=await fetch('http://127.0.0.1:5001/api/v1/appointments/my',{headers:{Authorization:`Bearer ${session.token}`}});
    const payload=JSON.parse(collection.item[1].request.body.raw);
    const own=(await existing.json()).data.find(a=>a.doctorId?._id===payload.doctorId&&a.date.slice(0,10)===payload.date&&a.timeSlot===payload.timeSlot&&a.status==='booked');
    if(own) await fetch(`http://127.0.0.1:5001/api/v1/appointments/${own._id}/cancel`,{method:'PATCH',headers:{Authorization:`Bearer ${session.token}`}});
    const api=await run(collection);summarize(api);
    assert.equal(evidence.executions.find(e=>e.name.startsWith('02')).status,201);
    assert.equal(evidence.executions.find(e=>e.name.startsWith('03')).status,409);
    await restore();
    const item=[];
    for(let i=1;i<=3;i++) {
      for(let n=0;n<2;n++) item.push({name:`Invalidate ${i}.${n+1}`,request:{method:'PATCH',url:`http://127.0.0.1:5001/api/v1/doctors/${session.doctor._id}`,auth:{type:'bearer',bearer:[{key:'token',value:'{{doctorToken}}',type:'string'}]}}});
      for(const cache of ['MISS','HIT'])item.push({name:`${cache} ${i}`,request:{method:'GET',url:'http://127.0.0.1:5001/api/v1/doctors'},event:[{listen:'test',script:{type:'text/javascript',exec:[`pm.test('X-Cache ${cache}', () => pm.expect(pm.response.headers.get('X-Cache')).to.eql('${cache}'));`]}}]});
    }
    const measured=await run({info:{name:'MediSlot paired cache timing',schema:collection.info.schema},variable:[{key:'doctorToken',value:session.doctorToken}],item});
    summarize(measured); assert.equal(measured.run.failures.length,0);
    const samples=evidence.executions.filter(e=>/^(MISS|HIT) \d$/.test(e.name));
    evidence.cache={};
    for(const type of ['MISS','HIT']){const times=samples.filter(e=>e.name.startsWith(type)).map(e=>e.timeMs);evidence.cache[type]={samplesMs:times,averageMs:times.reduce((a,b)=>a+b,0)/times.length};}
    fs.writeFileSync('evidence/measurements/api-results.json',JSON.stringify(evidence,null,2)+'\n');
    console.log('\nCACHE SUMMARY',JSON.stringify(evidence.cache,null,2));
    const booking=evidence.executions.find(e=>e.name.startsWith('02')).body.data;
    fs.writeFileSync('evidence/measurements/booking.json',JSON.stringify(booking,null,2)+'\n');
    console.log('Booking stored for Compass:',booking.appointmentNo);
  } finally { await restore(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
