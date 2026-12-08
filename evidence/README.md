# Set B submission evidence

Captured on 8 December 2026 from the running local MediSlot application. All patient data is synthetic.

| Requirement | Screenshot |
|---|---|
| MyAppointments with cards, badges and both filters | `screenshots/01-appointments.jpg` |
| Postman booking 201 | `screenshots/02-postman-booking-201.jpg` |
| Postman double-booking 409 | `screenshots/03-postman-conflict-409.jpg` |
| Build output with DoctorPanel chunk | `screenshots/04-build-output.jpg` |
| Slow 3G before and after doctor navigation | `screenshots/05a-network-before-doctor.jpg`, `05b-network-after-doctor.jpg` |
| Postman X-Cache MISS and HIT | `screenshots/06a-postman-cache-miss.jpg`, `06b-postman-cache-hit.jpg` |
| 201 response before reminder completion | `screenshots/07-reminder-log.jpg` |
| Saved Appointment in MongoDB Compass | `screenshots/08-compass-appointment.jpg` |

The build and reminder screenshots are browser views of verbatim captured stdout, not mock terminal interfaces. The corresponding raw logs are included in `measurements/`. Other screenshots are unmodified UI captures. The PDF uses the upper relevant region of the network/Compass screenshots for readability; the full originals remain here.

Cache timing table samples were collected using Newman (the Postman collection runner). The independent Postman desktop screenshots show different response times and are not represented as those six samples. Bundle comparisons used Vite production builds with only the DoctorPanel import changed programmatically for the eager baseline.

The Postman GUI demonstration uses the 12:00 slot; the runner demonstration uses 12:30. Both are real API bookings for the report patient. `saved-appointment.json` matches the GUI/Compass record. No JWT values, password hashes, real local `.env` files or unrelated database records are included.
