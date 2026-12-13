# Smart Internship & Placement Portal

A MERN application for students, recruiters, and placement administrators. The React client talks to an Express API backed by MongoDB.

## Requirements

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB connection string

## Run locally

1. Install dependencies from this folder:

   ```sh
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` (`Copy-Item server\.env.example server\.env` in PowerShell) and set `MONGO_URI` and a long random `JWT_SECRET`.
3. Start the API and React app:

   ```sh
   npm run dev
   ```

The client runs at `http://localhost:5173` and the API at `http://localhost:5000`. Create a student or recruiter account in the app. Public registration cannot grant the admin role. To create an admin using the server environment:

```sh
npm run create-admin --workspace server -- admin@example.com "a-long-password" "Portal Admin"
```

## Included workflows

- JWT sign-up/sign-in with student and recruiter roles
- Student profile editing and PDF resume uploads
- Job and internship search, eligibility checks, and applications
- Recruiter job posting and applicant status management
- Interview scheduling with in-app alerts
- Resume text skill matching, advanced opportunity filters, and certifications
- Optional SMTP email alerts when SMTP settings are configured
- Admin eligibility and placement analytics

Set `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` in `server/.env` to send email; otherwise notifications remain available in the portal.

## API

All API routes are under `/api`. `GET /api/health` checks server status. Protected routes use `Authorization: Bearer <token>`.
