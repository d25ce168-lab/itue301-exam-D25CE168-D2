"""Build the submission PDF from recorded measurements and original screenshots."""
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'evidence/measurements'
SHOTS = ROOT / 'evidence/screenshots'
OUT = ROOT / 'output/pdf/D25CE168_SetB_Report.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
W, H = landscape(A4)
M = 34
C = canvas.Canvas(str(OUT), pagesize=(W, H))
C.setTitle('D25CE168 - Set B - MediSlot Clinic Appointment Booking')
C.setAuthor('D25CE168 | D2')
ink, teal, muted = colors.HexColor('#17324a'), colors.HexColor('#087f83'), colors.HexColor('#536b7c')
body = ParagraphStyle('body', fontName='Helvetica', fontSize=10.5, leading=15, textColor=ink)
small = ParagraphStyle('small', parent=body, fontSize=9, leading=12)
page = 0

def begin(title, subtitle=''):
    global page
    page += 1
    C.setFillColor(teal); C.rect(0, H-8, W, 8, fill=1, stroke=0)
    C.setFillColor(muted); C.setFont('Helvetica-Bold', 8)
    C.drawString(M, H-29, 'ITUE301  /  SET B  /  D25CE168  /  D2')
    C.setFillColor(ink); C.setFont('Helvetica-Bold', 23)
    C.drawString(M, H-62, title)
    if subtitle:
        paragraph(subtitle, H-85, style=small)
    C.setStrokeColor(colors.HexColor('#dbe5eb')); C.line(M, 31, W-M, 31)
    C.setFillColor(muted); C.setFont('Helvetica', 8)
    C.drawString(M, 18, 'MediSlot Clinic Appointment Booking | 8 December 2026')
    C.drawRightString(W-M, 18, str(page))

def paragraph(text, top, width=None, x=M, style=body):
    p = Paragraph(text, style)
    _, h = p.wrap(width or W-2*M, H)
    p.drawOn(C, x, top-h)
    return top-h-12

def table(rows, top, widths):
    t = Table([[Paragraph(escape(str(cell)), small) for cell in row] for row in rows], colWidths=widths)
    t.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e1f1f2')),
        ('VALIGN',(0,0),(-1,-1),'TOP'),
        ('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),
        ('LINEBELOW',(0,0),(-1,-1),.4,colors.HexColor('#dbe5eb')),
    ]))
    _, h = t.wrap(W-2*M,H); t.drawOn(C,M,top-h)
    return top-h-14

def screenshot(file, title, subtitle, caption, top_pixels=None):
    begin(title, subtitle)
    image = ImageReader(str(SHOTS/file)); iw, ih = image.getSize()
    visible_h = min(top_pixels or ih, ih)
    top, bottom = H-112, 82
    scale = min((W-2*M)/iw, (top-bottom)/visible_h)
    dw, dh = iw*scale, ih*scale
    x = (W-dw)/2
    C.saveState()
    clip = C.beginPath(); clip.rect(x, top-visible_h*scale, dw, visible_h*scale)
    C.clipPath(clip, stroke=0)
    C.drawImage(image, x, top-dh, dw, dh, mask='auto')
    C.restoreState()
    paragraph(caption, 70, style=small)
    C.showPage()

bundle = json.loads((DATA/'bundle-sizes.json').read_text())
api = json.loads((DATA/'api-results.json').read_text())
saved = json.loads((DATA/'saved-appointment.json').read_text())
error = json.loads((DATA/'database-error.json').read_text())

begin('MediSlot Clinic Appointment Booking', 'Practical implementation and measured evidence | Roll D25CE168 | Batch D2')
y = paragraph('<b>Submission report</b><br/>React + Vite frontend, Express + Mongoose backend, MongoDB, JWT authentication, node-cache, and asynchronous appointment reminders.', H-123)
y = table([
    ['Area', 'Verified behavior'],
    ['Frontend', 'Controlled booking form; live video fee; protected routes; appointment cards, status badges, VIDEO tags and two combined filters; lazy Doctor Panel.'],
    ['API and database', 'Patient registration/login, doctor availability, booking, own appointment list, cancellation, forward-only status progression, schema validation and active-slot unique index.'],
    ['Performance', 'Eager/lazy production builds, Slow 3G browser navigation, three MISS/HIT pairs and non-blocking two-second reminder.'],
    ['Evidence', 'Direct app, Postman, Chrome DevTools and MongoDB Compass screenshots; verbatim build/server stdout; machine-readable measurements.'],
], y-2, [120,W-2*M-120])
repo = 'https://github.com/d25ce168-lab/itue301-exam-D25CE168-D2'
y = paragraph(f'<b>Repository:</b> <link href="{repo}" color="#087f83">{repo}</link>', y)
y = paragraph('All patient records shown are synthetic report data. The pre-existing clinic records were preserved. JWTs and local environment secrets are excluded from committed evidence.', y)
paragraph('The final submission commit SHA is supplied with the GitHub handoff; the report is stored in <b>output/pdf/D25CE168_SetB_Report.pdf</b>.', y, style=small)
C.showPage()

begin('Measured performance', 'Local API :5001 | production preview :4173 | Node v26.14.0 | Vite v6.4.6 | MongoDB 8.0.38')
y = paragraph('<b>Bundle size comparison</b> - identical source, replacing only the DoctorPanel import for the eager baseline. Decimal kB = 1,000 bytes.', H-115)
y = table([
    ['Build','Main JS bytes','Main gzip bytes','DoctorPanel bytes'],
    ['Before lazy loading','174,812','56,788','Included in main'],
    ['After lazy loading','175,689','57,248','395 (gzip 250)'],
], y, [200,180,180,W-2*M-560])
y = paragraph('The main chunk grows by <b>877 bytes</b>: this tiny placeholder does not offset the lazy loader overhead. The benefit demonstrated here is deferred loading on navigation, not a smaller initial bundle.', y)
y = paragraph('<b>GET /doctors cache timing</b> - measured with Newman, the Postman collection runner. Two PATCH calls before each pair invalidate the cache and restore the original availability.', y)
y = table([
    ['X-Cache','Sample 1','Sample 2','Sample 3','Average'],
    ['MISS','3 ms','3 ms','2 ms','2.67 ms'],
    ['HIT','1 ms','1 ms','1 ms','1.00 ms'],
], y, [150,150,150,150,W-2*M-600])
y = paragraph('HIT averaged <b>1.67 ms less</b> than MISS in these paired samples. Local transport and scheduling noise still matter; independent desktop screenshots show a 3 ms MISS and a 9 ms HIT. This is a small functional measurement, not a capacity benchmark.', y)
paragraph('<b>Slow 3G:</b> custom 400 kbit/s download/upload, 2,000 ms latency, browser cache disabled. DoctorPanel was absent after /book loaded, then fetched only on /doctor (200; 2.04 s).', y, style=small)
C.showPage()

screenshot('01-appointments.jpg','1. Appointment cards and filters','Production frontend | logged-in synthetic patient',
           'Five API-backed appointment states, both filters, video tags, formatted dates and conditional Cancel buttons are visible.')
screenshot('02-postman-booking-201.jpg','2. Successful booking - HTTP 201','Direct Postman desktop screenshot | POST /api/v1/appointments',
           'The submitted fee is 1; the server returns fee 400 for a video visit with a 500 consultation fee. The appointment number is returned.')
screenshot('03-postman-conflict-409.jpg','3. Slot conflict - HTTP 409','Direct Postman desktop screenshot | same doctor, UTC date and slot',
           'A repeat booking for the same active slot returns success:false and "This slot is already booked".')
screenshot('04-build-output.jpg','4. Separate production bundle chunk','Verbatim stdout displayed in a browser viewer | original log is committed',
           'The eager build has one JS chunk; the lazy build also emits DoctorPanel-DoFDDtHy.js. Exact bytes are in bundle-sizes.json.')
screenshot('05a-network-before-doctor.jpg','5a. Network before doctor navigation','Chrome DevTools | /book | Slow 3G | browser cache disabled',
           'The initial route downloads the main JS/CSS and doctors data. No DoctorPanel script appears. Full screenshot is committed.', top_pixels=1100)
screenshot('05b-network-after-doctor.jpg','5b. Network after doctor navigation','Chrome DevTools | /doctor | same Slow 3G recording',
           'DoctorPanel-DoFDDtHy.js appears only after navigation and completes with HTTP 200 in 2.04 s. Full screenshot is committed.', top_pixels=1100)
screenshot('06a-postman-cache-miss.jpg','6a. Cache response header - MISS','Direct Postman desktop screenshot | GET /api/v1/doctors',
           'X-Cache: MISS identifies a database-backed response. This independent desktop request took 3 ms.')
screenshot('06b-postman-cache-hit.jpg','6b. Cache response header - HIT','Direct Postman desktop screenshot | repeated GET within the 60-second TTL',
           'X-Cache: HIT identifies the cached response. This independent desktop request took 9 ms; paired runner samples are reported separately.')
screenshot('07-reminder-log.jpg','7. Response before reminder completion','Verbatim server stdout displayed in a browser viewer | ISO timestamps are UTC',
           'The 201 POST response is logged in 16 ms before REMINDER done, which follows REMINDER start by 2.001 seconds.')
screenshot('08-compass-appointment.jpg','8. Persisted appointment in MongoDB','Direct MongoDB Compass screenshot | medislot.appointments',
           f'Appointment {saved["appointmentNo"]} matches the desktop Postman booking: UTC midnight date, 12:00 video visit, fee 400, status booked.', top_pixels=1150)

begin('Validation, API design and scaling', 'Observed error response and database constraints')
y = paragraph('<b>Mapped database error</b> - registering the existing synthetic email again triggers MongoDB duplicate key (code 11000), mapped to HTTP 409 with no stack trace:', H-115)
y = paragraph('<font face="Courier">POST /api/v1/auth/register<br/>{"success": false, "message": "Duplicate value already exists"}</font>', y)
y = paragraph('<b>Schema and business-rule evidence</b><br/>The saved Appointment contains ObjectId references, UTC-midnight date, time slot, visit type, server-derived fee, status and timestamps. Four indexes were verified: _id, unique appointmentNo, patientId/date, and the unique doctorId/date/timeSlot partial index for booked, checked-in, in-consultation and completed. Cancelled records are excluded, allowing rebooking.', y)
y = paragraph('<b>Richardson Maturity Model: Level 2</b><br/>Resource-oriented URLs use HTTP verbs and meaningful status codes.<br/>Responses do not provide hypermedia navigation controls, so the API does not reach Level 3.', y)
y = paragraph('<b>Three backend instances behind a load balancer</b><br/>1. node-cache is per process and can disagree across instances; use shared Redis caching/invalidation.<br/>2. In-process EventEmitter work can be lost on restart and is not shared; use RabbitMQ or BullMQ with durable delivery.<br/>3. Read-then-write slot checks can race; the database partial unique index supplies the atomic constraint and duplicate-key handling.<br/>4. Keep HTTP services stateless by placing durable/shared state in MongoDB, Redis and the queue.', y)
paragraph('<b>Reproduction sources</b><br/>README.md; scripts/measure-bundles.mjs; scripts/prepare-evidence.cjs; scripts/measure-api.cjs; evidence/MediSlot.postman_collection.json; evidence/measurements/ and evidence/screenshots/. Local .env files and JWTs are not included.', y, style=small)
C.showPage()
C.save()
print(f'Created {OUT} ({page} pages)')
