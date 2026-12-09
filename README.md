# 🩺 Doctor Appointment Booking System

A modern and user-friendly web application for booking and managing doctor appointments.

The application has a React frontend and an Express/MongoDB backend. The backend provides patient, doctor, and administrator APIs; email delivery and payment processing require provider credentials in the backend environment.

---

## 🚧 Project Status

**Current Status: Frontend and backend are available**

The frontend connects to the backend using `VITE_BACKEND_URL`. Patient account creation requires email verification; set up SMTP delivery as described below before using signup. Do not commit environment files or provider credentials.

### Email OTP signup

Copy the settings from `backend/.env.example` into `backend/.env` and set values from your email provider. `MAIL_FROM` should be an address authorized by that provider. Set `FRONTEND_URL` to your public frontend origin so confirmation email action links open the right site. Signup sends a 6-digit code that expires after 10 minutes; resends are rate-limited and verification attempts are capped. A user account is created only after the email code is verified.

The registration API endpoints are `POST /api/user/register`, `POST /api/user/resend-otp`, and `POST /api/user/verify-otp`.

---

## 🎯 Project Objective

The main objective of this project is to develop a complete online doctor appointment platform that allows patients to easily find doctors, view their availability, book appointments, and manage their appointments.

The system will also provide dedicated functionalities for doctors and administrators to manage appointments, schedules, users, and other healthcare-related operations.

---

## ✨ Planned Features

### 👤 Patient

- User registration and login
- Browse available doctors
- Search doctors by specialization
- View doctor profiles
- View available appointment slots
- Book appointments
- View upcoming appointments
- View appointment history
- Cancel appointments
- Manage personal profile
- Online payment for consultations

### 👨‍⚕️ Doctor

- Doctor registration/login
- Doctor profile management
- Manage availability
- View scheduled appointments
- Accept or reject appointments
- Update appointment status
- View patient information
- Manage consultation schedule

### 🛠️ Admin

- Local prototype admin login
- Manage patients
- Manage doctors
- Approve doctor registrations
- Manage appointments
- Manage doctor specializations
- Monitor system activity
- View appointment statistics

---

## 🖥️ Frontend Features

- 🏠 Home Page
- 👤 Browser-local patient and administrator accounts
- 📝 Admin-created browser-local doctor accounts
- 👨‍⚕️ Doctors Listing
- 🔎 Doctor Search
- 🩺 Doctor Profile
- 📅 Browser-local appointment booking
- 📋 Patient appointments and doctor appointment management
- ✉️ Email delivery is not enabled in local prototype mode
- 👤 User Profile
- 👨‍⚕️ Doctor Dashboard
- 🛠️ Admin Dashboard
- 💳 Payment UI (payments are not connected)

---

## 🛠️ Technology Stack

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- Tailwind CSS
- React Router
- Axios

### Backend

- Node.js
- Express.js
- MongoDB and Mongoose
- REST APIs with role-based authorization

### Authentication

- Browser-local password hashing for demonstration only
- Role-based UI routing; not a security boundary

---

## 🏗️ Planned System Architecture

```text
                         Doctor Appointment
                              System
                                  |
             ┌────────────────────┼────────────────────┐
             │                    │                    │
             ▼                    ▼                    ▼
         Patient              Doctor                Admin
             │                    │                    │
             └────────────────────┼────────────────────┘
                                  │
                                  ▼
                         React Frontend
                                  │
                                  ▼
                         REST API / Backend
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                    ▼                           ▼
                MongoDB                  Payment Gateway
