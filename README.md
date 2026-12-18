# Smart Internship and Placement Portal

In many educational institutions, internship and placement activities are managed through manual processes, spreadsheets, emails, and multiple disconnected platforms. These traditional methods make it difficult for students to track internship opportunities, placement notifications, application status, eligibility criteria, interview schedules, and recruitment updates in a centralized manner.

Placement officers also face challenges in managing student profiles, verifying eligibility, coordinating company recruitment activities, maintaining placement records, and generating reports. Similarly, companies may find it difficult to identify eligible candidates and manage recruitment activities efficiently.

The proposed Smart Internship and Placement Management Portal aims to develop a centralized, web-based platform using the MERN Stack (MongoDB, Express.js, React.js, and Node.js) to simplify and automate internship and campus placement activities.

The system provides separate dashboards for students, placement officers (administrators), and recruiters. Students can create profiles, upload resumes, explore internship and job opportunities, check eligibility, apply for opportunities, and track their application status. Placement officers can manage student information, company details, job postings, eligibility criteria, recruitment drives, interview schedules, and placement statistics. Recruiters can post job openings, view eligible applicants, shortlist candidates, and update recruitment results.

Additionally, the portal provides automated notifications, application tracking, resume management, advanced search and filtering, and analytical dashboards to improve transparency and communication between students, institutions, and recruiters.

The main objective is to reduce manual workload, improve recruitment coordination, provide equal access to opportunities, and create an efficient, transparent, and organized internship and placement management process.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Features and Future Enhancements](#features-and-future-enhancements)
- [Developer](#developer)

## Overview

The Smart Internship and Placement Portal provides a single platform for:

- Students to build profiles, upload resumes, discover opportunities, and track applications.
- Recruiters to publish opportunities and manage candidate applications.
- Placement administrators to monitor placement activity and platform statistics.

The application uses role-based authentication, eligibility checks, PDF resume parsing, application notifications, and placement analytics.

## Features

### Student Portal

- Register and sign in.
- Manage department, CGPA, graduation year, skills, and certifications.
- Upload a PDF resume.
- Search internships and full-time opportunities.
- Filter opportunities by company, location, skills, and minimum salary.
- View eligibility results based on profile and resume information.
- Apply for eligible opportunities.
- Track application status and interview details.
- View in-app notifications.

### Recruiter Portal

- Register with a company name.
- Create, edit, close, reopen, and delete opportunities.
- Define department, CGPA, graduation year, and skill requirements.
- Review applications and candidate profiles.
- Download candidate resumes.
- Shortlist candidates or mark applications as rejected.
- Schedule interviews and send application notifications.

### Admin Portal

- Create an admin account through the server command.
- View all opportunities and applications.
- Manage candidate status and interview schedules.
- View student, recruiter, opportunity, application, selected-candidate, and placement-rate statistics.

### Advanced Features

- JWT authentication with seven-day tokens.
- Password hashing with bcrypt.
- Role-based API authorization.
- PDF resume upload and text extraction.
- Skill and eligibility matching.
- Duplicate application prevention.
- Optional SMTP email notifications.
- Responsive React dashboard.

## Screenshots

### Account registration

| | |
|---|---|
| **Student registration** | **Recruiter registration** |
| <a href="screenshots/Screenshot%202026-12-13%20191137.png"><img src="screenshots/Screenshot%202026-12-13%20191137.png" alt="Student registration screen" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20191156.png"><img src="screenshots/Screenshot%202026-12-13%20191156.png" alt="Recruiter registration screen" width="440"></a> |

### Recruiter workflow

| **Overview** | **Opportunities** |
|---|---|
| <a href="screenshots/Screenshot%202026-12-13%20191327.png"><img src="screenshots/Screenshot%202026-12-13%20191327.png" alt="Recruiter dashboard overview" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20191347.png"><img src="screenshots/Screenshot%202026-12-13%20191347.png" alt="Recruiter opportunities screen" width="440"></a> |
| **Manage roles** | **Applications** |
| <a href="screenshots/Screenshot%202026-12-13%20191441.png"><img src="screenshots/Screenshot%202026-12-13%20191441.png" alt="Recruiter manage roles and applicants screen" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20191401.png"><img src="screenshots/Screenshot%202026-12-13%20191401.png" alt="Recruiter applications screen" width="440"></a> |
| **Notifications** | |
| <a href="screenshots/Screenshot%202026-12-13%20191416.png"><img src="screenshots/Screenshot%202026-12-13%20191416.png" alt="Recruiter notifications screen" width="440"></a> | |

### Student workflow

| **Overview** | **Profile and resume** |
|---|---|
| <a href="screenshots/Screenshot%202026-12-13%20191538.png"><img src="screenshots/Screenshot%202026-12-13%20191538.png" alt="Student dashboard overview" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20191650.png"><img src="screenshots/Screenshot%202026-12-13%20191650.png" alt="Student profile and resume screen" width="440"></a> |
| **Explore opportunities** | **Applications** |
| <a href="screenshots/Screenshot%202026-12-13%20191602.png"><img src="screenshots/Screenshot%202026-12-13%20191602.png" alt="Student opportunities screen" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20191617.png"><img src="screenshots/Screenshot%202026-12-13%20191617.png" alt="Student applications screen" width="440"></a> |
| **Notifications** | **Overview (browser capture)** |
| <a href="screenshots/Screenshot%202026-12-13%20191632.png"><img src="screenshots/Screenshot%202026-12-13%20191632.png" alt="Student notifications screen" width="440"></a> | <a href="screenshots/Screenshot%202026-12-13%20210954.png"><img src="screenshots/Screenshot%202026-12-13%20210954.png" alt="Student dashboard overview in a browser" width="440"></a> |

## User Roles

| Role | Responsibilities |
|---|---|
| Student | Create a profile, upload a resume, search opportunities, apply, and track applications. |
| Recruiter | Post opportunities and manage applicants for their own company. |
| Admin | Manage platform-wide opportunities and applications and view placement analytics. |

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript, CSS, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| File Upload | Multer |
| Resume Parsing | pdf-parse |
| Email | Nodemailer |
| Testing | Node.js built-in test runner |

## System Architecture

```text
React Frontend
      |
      | HTTP and Bearer JWT
      v
Express REST API
      |
      | Mongoose
      v
MongoDB
```

The API is mounted under `/api`. The frontend communicates with the backend through `client/src/api.js`. MongoDB stores users, opportunities, applications, and notifications.

## Project Structure

```text
smart/
|-- client/
|   |-- src/
|   |   |-- App.jsx
|   |   |-- api.js
|   |   |-- main.jsx
|   |   `-- styles.css
|   `-- package.json
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- scripts/
|   |   |-- services/
|   |   |-- utils/
|   |   |-- app.js
|   |   `-- server.js
|   |-- uploads/
|   |-- .env.example
|   `-- package.json
|-- package.json
`-- README.md
```

## Installation and Setup

### Prerequisites

- Node.js 20 or newer
- npm
- MongoDB running locally or a MongoDB Atlas connection string
- Git

### Clone the Repository

```bash
git clone <your-repository-url>
cd smart
```

### Install Dependencies

From the repository root:

```bash
npm install
```

This installs the root tooling and both workspace dependencies.

### Configure the Server

Copy the environment example:

PowerShell:

```powershell
Copy-Item server\.env.example server\.env
```

Update `MONGO_URI` and `JWT_SECRET` in `server/.env`.

## Environment Variables

| Variable | Required | Description |
|---|---:|---|
| `PORT` | No | API port. Defaults to `5000`. |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens. |
| `CLIENT_URL` | No | Allowed frontend origin. Defaults to `http://localhost:5173`. |
| `SMTP_HOST` | No | SMTP server host for email notifications. |
| `SMTP_PORT` | No | SMTP server port. |
| `SMTP_SECURE` | No | Set to `true` for implicit TLS. |
| `SMTP_USER` | No | SMTP account username. |
| `SMTP_PASS` | No | SMTP account password. |
| `SMTP_FROM` | No | Sender email address. |

`SMTP_*` settings are optional. The application continues to create in-app notifications when SMTP is not configured.

## Running the Application

Start the API and React client together:

```bash
npm run dev
```

The application is available at:

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

Create a student or recruiter account through the registration form. Public registration does not allow admin role creation.

### Create an Admin Account

```bash
npm run create-admin --workspace server -- admin@example.com "a-long-password" "Portal Admin"
```

Sign in with the created account to access the admin dashboard.

### Run Workspace Commands Separately

```bash
npm run dev --workspace server
npm run dev --workspace client
npm run build
npm run lint
npm test
```

## API Reference

All endpoints are prefixed with `/api`. Protected endpoints require:

```text
Authorization: Bearer <token>
```

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a student or recruiter. |
| POST | `/api/auth/login` | Public | Sign in and receive a JWT. |
| GET | `/api/auth/me` | Authenticated | Get the current user. |

Registration requires `fullName`, `email`, and `password`. Recruiters must also provide `companyName`. Login requires `email` and `password`. Public registration accepts only `student` and `recruiter` roles.

### Profile

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/profile` | Student | Get the student profile. |
| PATCH | `/api/profile` | Student | Update profile information. |
| POST | `/api/profile/resume` | Student | Upload a PDF resume. |
| GET | `/api/profile/resume` | Student | Download the uploaded resume. |

Profile updates accept `department`, `cgpa`, `graduationYear`, `skills`, and `certifications`. Resume uploads use multipart form data with the field name `resume`; the file must be PDF and no larger than 5 MB.

### Opportunities

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/opportunities` | Public or student | List open opportunities and optional eligibility results. |
| GET | `/api/opportunities/mine` | Recruiter or admin | List managed opportunities. |
| GET | `/api/opportunities/:id` | Public | Get an opportunity. |
| POST | `/api/opportunities` | Recruiter or admin | Create an opportunity. |
| PATCH | `/api/opportunities/:id` | Owner recruiter or admin | Update or change opportunity status. |
| DELETE | `/api/opportunities/:id` | Owner recruiter or admin | Delete an opportunity and its applications. |

Supported opportunity query parameters include `search`, `type`, `company`, `location`, `skills`, and `minSalary`.

Create and update requests support `title`, `type`, `location`, `workMode`, `description`, `salary` or `salaryMin`, `departments`, `minimumCgpa`, `graduationYear`, `skills`, and `deadline`. `type` must be `Internship` or `Full-time`; opportunity status must be `open` or `closed`. Recruiters can manage only opportunities they created, while admins can manage all opportunities.

### Applications

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/applications/:opportunityId` | Student | Apply for an opportunity. |
| GET | `/api/applications/mine` | Student | List the student's applications. |
| GET | `/api/applications/managed` | Recruiter or admin | List applications managed by the user. |
| PATCH | `/api/applications/:applicationId/status` | Recruiter or admin | Update application status. |
| PUT | `/api/applications/:applicationId/interview` | Recruiter or admin | Schedule an interview. |
| GET | `/api/applications/:applicationId/resume` | Authorized user | Download an applicant resume. |

Status updates accept `shortlisted`, `interview`, `selected`, or `rejected`. Interview scheduling requires a future `scheduledAt`, a `mode` of `Online` or `On-site`, a non-empty `location`, and optional `notes`.

### Notifications and Analytics

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/notifications` | Authenticated | Get recent notifications and unread count. |
| PATCH | `/api/notifications/read-all` | Authenticated | Mark all notifications as read. |
| PATCH | `/api/notifications/:notificationId/read` | Authenticated | Mark one notification as read. |
| GET | `/api/analytics` | Admin | Get placement dashboard statistics. |
| GET | `/api/health` | Public | Check API availability. |

## Testing

Run the server test suite:

```bash
npm test
```

The tests cover server-side eligibility logic. Important workflows to validate manually include registration and login, role restrictions, profile updates, resume upload, eligibility checks, opportunity management, application submission, status updates, interview scheduling, notifications, and analytics.

### Validation Checklist

- MongoDB connection succeeds.
- Frontend and backend communicate correctly.
- Student, recruiter, and admin permissions are enforced.
- Invalid or expired opportunities cannot receive applications.
- Duplicate applications are rejected.
- Resume uploads accept valid PDF files and reject unsupported or oversized files.
- Application status and interview notifications are created.
- Placement analytics match application records.

## Features and Future Enhancements

Potential future improvements include:

- AI-based resume screening.
- Advanced resume and job skill matching.
- Automated interview scheduling.
- AI-powered career recommendations.
- Online aptitude and coding assessments.
- Real-time notifications.
- Video interview integration.
- Department-level placement reports.
- CSV and PDF report exports.

Developer:

- **Developer:** `[Krishnaprathap G]`
- **Email:** `[krishnaprathap.g2023lcse@sece.ac.in]`
- **GitHub:** `[https://github.com/krishna14042005]`
