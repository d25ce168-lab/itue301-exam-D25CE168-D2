const events = require('../events/appointmentEvents');

events.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} ${appointmentNo} ${doctorName} ${date} ${timeSlot}`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log(`[REMINDER] done ${new Date().toISOString()} ${appointmentNo}`);
  } catch (error) {
    console.error('[REMINDER] error', error.message);
  }
});
