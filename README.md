# MediSlot Clinic Appointment Booking

MediSlot is a React + Vite frontend and Express + Mongoose backend for patient appointment booking, doctor availability, and appointment status tracking.

## Run locally

### MongoDB

1. Start a local MongoDB server, or create a MongoDB Atlas database.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`.
3. Run `npm install` in `backend`, then run `npm run seed` to create three doctors and the doctor login shown by the script.

### Backend

```bash
cd backend
npm install
npm start
```

The API runs on `http://localhost:5000` by default. `GET /health` is the health check.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in `frontend/.env` if the backend is not using `http://localhost:5000/api/v1`.
Open the HTTP URL printed by Vite (normally `http://localhost:5173`); opening `frontend/index.html` directly with `file://` cannot run the React app. If port 5000 is occupied, set backend `PORT=5001` and frontend `VITE_API_URL=http://localhost:5001/api/v1`.

## API design

### Doctor panel

Doctor accounts have a `User.doctorId` reference to their clinic `Doctor` profile. For an existing database, run `npm run link-doctors` in `backend`: it links only unassigned doctor logins with one exact name match and leaves passwords and clinic records unchanged. Unmatched accounts receive 403 until an administrator assigns the correct `doctorId`; profile ownership is never inferred from a client-supplied ID.

`GET /api/v1/appointments/doctor` returns only the authenticated doctor's appointments, ordered by date/time, with patient name/phone. The lazy-loaded `/doctor` page shows loading, error and empty states, patient details, and buttons for `booked → checked-in → in-consultation → completed`. Refresh loads new patient bookings. Completed/cancelled visits have no update button. Expired sessions return to login.

The status PATCH and doctor-availability PATCH enforce this same ownership. Status changes and patient cancellations use conditional database updates so concurrent requests cannot overwrite one another. Existing login tokens work after profile linking; no password reset is required.

Run `npm test` in `backend` to verify doctor isolation, access control, valid/invalid transitions, booking visibility, and concurrent cancellation/update behavior. Tests use and remove a uniquely named temporary MongoDB database, never the clinic database. MongoDB must be running.

The screenshots and performance tables below document the earlier exam submission with the placeholder DoctorPanel. They are historical measurements and do not describe the expanded functional panel's current bundle size.

Richardson Maturity Model: **Level 2**. The API uses resource-oriented URLs, HTTP verbs, JSON representations, and meaningful HTTP status codes. It does not implement hypermedia controls, so it does not reach Level 3.

## Measurement evidence

Measured on 8 December 2026 against local MongoDB 8.0.38 and the API on port 5001, using Node v26.14.0 and Vite v6.4.6. Raw data and full-resolution screenshots are under [`evidence/`](evidence/). The report is [`D25CE168_SetB_Report.pdf`](output/pdf/D25CE168_SetB_Report.pdf).

### Lazy-loaded bundle size

| Build | Main JS bundle | DoctorPanel chunk | Evidence |
|---|---:|---:|---|
| Before lazy loading | 174,812 bytes (174.81 kB); gzip 56,788 bytes | None (eager import) | `evidence/measurements/build-output.txt` |
| After lazy loading | 175,689 bytes (175.69 kB); gzip 57,248 bytes | 395 bytes; gzip 250 bytes | `evidence/measurements/bundle-sizes.json` |

The same source was built with an eager DoctorPanel import and with the production lazy import using `node scripts/measure-bundles.mjs`. The source files were not modified for the baseline. Sizes use decimal kB (1,000 bytes). For this tiny placeholder panel, lazy loading adds 877 bytes to the main bundle; the loader overhead exceeds the deferred component size, so this is evidence of route splitting rather than a bundle-size saving.

Chrome DevTools screenshots show `DoctorPanel-DoFDDtHy.js` absent after loading `/book` and fetched only on navigation to `/doctor` (200, 2.04 s). Cache was disabled and a custom **Slow 3G** profile used 400 kbit/s download/upload and 2,000 ms latency. The production preview was served on port 4173.

### Doctors cache timing

| Request | 1 | 2 | 3 | Average |
|---|---:|---:|---:|---:|
| MISS (X-Cache: MISS) | 3 ms | 3 ms | 2 ms | 2.67 ms |
| HIT (X-Cache: HIT) | 1 ms | 1 ms | 1 ms | 1.00 ms |

Measured using Newman (the Postman collection runner), with three paired MISS/HIT requests. Before each pair, the doctor-only PATCH was called twice to invalidate the cache and restore the original availability; X-Cache assertions passed for all six samples. These localhost timings include client/transport overhead and are not a load benchmark. HIT averaged 1.67 ms less than MISS because the database read was avoided; individual requests can still vary (the independent desktop screenshots show 3 ms MISS and 9 ms HIT).

The captured server log shows POST `/api/v1/appointments` returning 201 in 16 ms between `[REMINDER] start` at `08:48:45.978Z` and `[REMINDER] done` at `08:48:47.979Z`. This proves the response did not wait for the two-second reminder. Full logs are in `evidence/measurements/api.log`.

## Evidence and reproduction

- `evidence/screenshots/`: appointment cards, Postman 201/409, build output, before/after Slow 3G network captures, Postman MISS/HIT headers, reminder stdout, and the saved document in MongoDB Compass.
- `evidence/MediSlot.postman_collection.json`: importable requests; run patient login before protected patient requests, and doctor login before the availability PATCH. Token variables are blank in the committed file.
- `evidence/measurements/`: exact bundle bytes, Postman runner samples and output, API response bodies, duplicate-email error, saved appointment, indexes, and server stdout. Authentication tokens are omitted.
- `scripts/prepare-evidence.cjs` creates synthetic report accounts and five appointment states through the API (the doctor role is seeded directly). It preserves existing clinic records. Demo patient: `report.patient@medislot.test` / `Report@123`; demo doctor: `report.doctor@medislot.test` / `Doctor@123`. These are local test accounts only.
- To reproduce: start the apps, run `node scripts/prepare-evidence.cjs`, install Newman with `npm install --prefix tmp/evidence-tools newman --ignore-scripts --no-audit --no-fund`, then run `node scripts/measure-api.cjs` and `node scripts/measure-bundles.mjs`. Measurements may differ between runs.
- Build/reminder screenshots display verbatim captured stdout in a simple browser viewer; they are not mock terminal windows. Postman, Chrome DevTools, Compass, and app screenshots are direct UI captures.
- To regenerate the PDF, install ReportLab/Pillow in a Python environment and run `python scripts/build-report.py` from the project root.

## Scaling analysis

With three backend instances behind a load balancer, `node-cache` becomes per-instance and can return inconsistent doctor availability; use Redis for shared caching and invalidation.
The in-process EventEmitter is also local to one process, so replace it with a shared queue such as RabbitMQ or BullMQ for reliable background reminders.
The read-then-write slot check can race across instances; keep the partial unique MongoDB index on `{ doctorId, date, timeSlot }` for active statuses and handle duplicate-key errors.
These changes keep the HTTP service stateless: shared state belongs in MongoDB, Redis, or a message broker rather than process memory.

## Manual checklist

- [x] Configure local `.env` files (excluded from Git), start MongoDB and both apps, and verify patient registration and booking.
- [x] Capture screenshots and record bundle/cache measurements.
- [x] Create `D25CE168_SetB_Report.pdf` with evidence and analysis.
- [ ] Submit the repository link, final commit SHA, and PDF through the faculty form.
