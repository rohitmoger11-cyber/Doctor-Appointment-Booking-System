# HealthHub backend

The Express API provides patient email verification, role-based authentication, doctor profiles, and persisted appointments. When a doctor confirms an appointment, the API emails the patient the doctor, date, time, fee, and clinic address.

## Setup

1. Install Node.js 20 or newer and start MongoDB locally, or create a MongoDB Atlas database.
2. Create `backend/.env` directly. Do not copy or commit credentials, and do not share them in chat.
3. Configure the variables listed below. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are required for admin login; the admin password must be at least 12 characters.
4. In this directory, run `npm install`, then `npm run dev`.
5. In another terminal, run the frontend with `cd ../frontend` and `npm run dev`.

Required `.env` values:

- `MONGODB_URI`
- `JWT_SECRET` and `OTP_HASH_SECRET` (each at least 32 characters)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`
- `SMTP_SECURE` (`true` when the SMTP connection uses TLS)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`
- `DOCTOR_EMAIL` and `DOCTOR_PASSWORD` are optional for a development-only doctor portal login; the password must be a unique secret of at least 12 characters and no more than 72 bytes
- `PORT` is optional and defaults to `4000`

For Gmail SMTP, enable 2-step verification and create an app password. Use that app password as `SMTP_PASS`; do not use your normal account password.

## Implemented flows

- Patients register with email OTP verification, log in, and manage appointments.
- Admins log in using the configured admin credentials and create doctor accounts and profiles. Share each doctor's temporary password privately.
- In development, valid `DOCTOR_EMAIL` and `DOCTOR_PASSWORD` credentials can open an isolated doctor panel without a database account. It shows sample appointments that are not persisted and cannot send email. The fallback is disabled in production.
- For a full doctor workflow, an admin must create the doctor's profile. The configured credentials can then sign in to that profile. Restart the backend after changing environment values.
- Patients can book available slots with backend-managed doctors. Their appointments are stored in MongoDB.
- Doctors log in with the account created by the admin and manage their appointments. Confirming an appointment sends the patient a confirmation email. If delivery fails, the doctor can retry from the dashboard.
- Built-in demo doctors and legacy local appointments remain frontend-only and do not send confirmation emails.

## Email signup flow

- `POST /api/auth/register/request-otp` accepts `{ "name", "email", "password" }`.
- `POST /api/auth/register/resend-otp` accepts `{ "email" }`.
- `POST /api/auth/register/verify-otp` accepts `{ "email", "otp" }`.
- `POST /api/auth/login` authenticates a patient, doctor, or admin.
- `GET /api/auth/me` returns the current signed-in user.
- `POST /api/auth/logout` clears the HTTP-only session cookie.

Codes are six digits, expire after 10 minutes, can be resent after 60 seconds, and allow at most five verification attempts. Passwords are bcrypt-hashed, OTP values are HMAC-hashed in MongoDB, and login sessions use HTTP-only cookies.
