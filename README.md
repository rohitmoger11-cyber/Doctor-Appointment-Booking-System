# 🩺 Doctor Appointment Booking System

A modern and user-friendly web application for booking and managing doctor appointments.

The application currently runs as a browser-local React prototype while the backend is rebuilt from scratch.

---

## 🚧 Project Status

**Current Status: Browser-local frontend prototype; backend removed**

The frontend does not require a backend server. Accounts, doctor changes, profiles, and appointments are stored in the current browser using local storage. This mode is for UI development and demonstrations only; it is not secure, data is not shared across browsers/devices, and no real email or payment is processed.

On a fresh browser, use **Create account** and choose **Set up local administrator** to create the first admin login. Patient accounts can be created afterward. Admins can add doctors and set their local login passwords. All roles use the shared login page.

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
