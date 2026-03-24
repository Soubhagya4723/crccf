# Resume Builder Backend

Express + SQLite backend for the resume builder app.

## Features implemented

- Resume CRUD with unique IDs (`RES-YYYY-XXXX`)
- SQLite database persistence
- 20-minute submission window control
- PDF generation (A4) with optional password protection (`UserName-DOB`)
- 24-hour expiring download links
- Download count tracking
- Email sharing (real SMTP or mocked mode)
- WhatsApp sharing (real Twilio or mocked mode)
- WhatsApp resend protection (one-time send per resume)
- Share history storage
- Activity logging
- Admin APIs for resumes, logs, share history, and feature toggles

## Folder structure

- `src/config.js`: Environment and paths
- `src/db.js`: SQLite schema and data access
- `src/routes/publicRoutes.js`: Public API routes
- `src/routes/adminRoutes.js`: Admin API routes
- `src/utils/pdfGenerator.js`: PDF creation logic
- `src/services/mailer.js`: Email sender service
- `src/services/whatsapp.js`: WhatsApp sender service
- `data/resume-builder.db`: SQLite database file (auto-created)
- `storage/pdfs`: Generated PDFs

## Setup

1. Install dependencies:
   - `cd backend`
   - `npm install`
2. Configure environment:
   - Copy `.env.example` to `.env`
3. Start server:
   - `npm run dev`

Backend default URL: `http://localhost:5000`

## Key API endpoints

- `GET /api/health`
- `GET /api/access-status`
- `POST /api/resumes`
- `GET /api/resumes/:resumeId`
- `PUT /api/resumes/:resumeId`
- `DELETE /api/resumes/:resumeId`
- `POST /api/resumes/:resumeId/pdf`
- `GET /api/download/:token`
- `GET /api/resumes/:resumeId/download-count`
- `POST /api/resumes/:resumeId/print`
- `POST /api/resumes/:resumeId/share/email`
- `POST /api/resumes/:resumeId/share/whatsapp`
- `GET /api/resumes/:resumeId/share-history`
- `GET /api/admin/feature-flags`
- `PUT /api/admin/feature-flags`
- `GET /api/admin/resumes`
- `GET /api/admin/resumes/:resumeId`
- `PUT /api/admin/resumes/:resumeId`
- `DELETE /api/admin/resumes/:resumeId`
- `GET /api/admin/share-history`
- `GET /api/admin/activity-logs`

## Frontend integration

Set frontend env:

- `VITE_API_BASE_URL=http://localhost:5000/api`

Your frontend already requests feature flags from:

- `/admin/feature-flags`

which maps to:

- `http://localhost:5000/api/admin/feature-flags`

