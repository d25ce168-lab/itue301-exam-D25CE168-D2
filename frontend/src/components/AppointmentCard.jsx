const statusColours = { booked: 'blue', 'checked-in': 'teal', 'in-consultation': 'orange', completed: 'green', cancelled: 'grey' };

function formatDate(value) {
  const date = new Date(value);
  return `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${date.getUTCFullYear()}`;
}

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  return <article className="appointment-card">
    <div className="card-top"><span className="appointment-no">{appointmentNo}</span><span className={`pill ${statusColours[status] || 'grey'}`}>{status}</span></div>
    <h3>{doctorName}</h3>
    <div className="details"><span>{formatDate(date)}</span><span>{timeSlot}</span><span>₹{fee}</span>{visitType === 'video' && <span className="video-tag">VIDEO</span>}</div>
    {status === 'booked' && <button className="cancel" onClick={() => onCancel(appointmentNo)}>Cancel</button>}
  </article>;
}
