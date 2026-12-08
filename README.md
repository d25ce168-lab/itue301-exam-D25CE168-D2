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

Richardson Maturity Model: **Level 2**. The API uses resource-oriented URLs, HTTP verbs, JSON representations, and meaningful HTTP status codes. It does not implement hypermedia controls, so it does not reach Level 3.

## Measurement evidence

Record the measurements from the local build and Postman/Thunder Client runs before submission.

### Lazy-loaded bundle size

| Build | Main JS bundle | DoctorPanel chunk | Evidence |
|---|---:|---:|---|
| Before lazy loading | TODO | TODO | TODO |
| After lazy loading | TODO | TODO | `npm run build` output |

The `DoctorPanel` route uses `React.lazy` and Vite emits it as a separate chunk; verify it in `frontend/dist/assets` and in the browser Network tab when `/doctor` opens.

### Doctors cache timing

| Request | 1 | 2 | 3 | Average |
|---|---:|---:|---:|---:|
| MISS (X-Cache: MISS) | TODO ms | TODO ms | TODO ms | TODO ms |
| HIT (X-Cache: HIT) | TODO ms | TODO ms | TODO ms | TODO ms |

Interpretation: HIT responses should normally be faster because they avoid the MongoDB read, while a PATCH invalidation makes the next doctors request a MISS.

## Scaling analysis

With three backend instances behind a load balancer, `node-cache` becomes per-instance and can return inconsistent doctor availability; use Redis for shared caching and invalidation.
The in-process EventEmitter is also local to one process, so replace it with a shared queue such as RabbitMQ or BullMQ for reliable background reminders.
The read-then-write slot check can race across instances; keep the partial unique MongoDB index on `{ doctorId, date, timeSlot }` for active statuses and handle duplicate-key errors.
These changes keep the HTTP service stateless: shared state belongs in MongoDB, Redis, or a message broker rather than process memory.

## Manual checklist

- [ ] Create `backend/.env` and `frontend/.env`; never commit either file.
- [ ] Start MongoDB and run `npm run seed` from `backend`.
- [ ] Run both servers and register a patient.
- [ ] Capture the required screenshots: appointment cards and filters, 201 booking, 409 double booking, lazy chunk/network evidence, X-Cache MISS/HIT, reminder logs, and a saved Appointment document.
- [ ] Replace the TODO measurement cells with your own recorded bundle sizes and response times.
- [ ] Run `git status`, commit the project, and submit the repository link/SHA and report according to your course instructions.
