# JuaConnect Deployment Guide

## 1. Overview

JuaConnect is deployed as a full-stack application using three cloud services:

| Component | Platform | Purpose |
|---|---|---|
| Frontend | Vercel | Hosts the React application |
| Backend | Render | Hosts the NestJS API |
| Database | Neon | Managed PostgreSQL database |

### Production URLs

- **Frontend:** https://juaconnect.vercel.app/
- **Backend API:** https://juaconnect-api-az2s.onrender.com
- **GitHub Repository:** https://github.com/k-eric/juaconnect

---

## 2. Database Deployment – Neon

JuaConnect uses PostgreSQL hosted on Neon.

### Deployment steps

1. Create a PostgreSQL project on Neon.
2. Create or select the `juaconnect` database.
3. Obtain the pooled connection string for application connections.
4. Obtain the direct connection string for database migrations.
5. Configure both connection strings in the backend environment variables.

### Environment variables

```env
DATABASE_URL=your_neon_pooled_connection_string
DIRECT_URL=your_neon_direct_connection_string
```

The actual credentials must remain private and must never be committed to GitHub.

---

## 3. Backend Deployment – Render

The backend is built with NestJS, Prisma and PostgreSQL.

### Deployment configuration

| Setting | Value |
|---|---|
| Service name | juaconnect-api |
| Platform | Render |
| Root directory | api |
| Build command | npm install && npx prisma migrate deploy && npm run build |
| Start command | npm run start:prod |

### Environment variables

Configure the following variables in the Render dashboard:

```env
DATABASE_URL=your_neon_pooled_connection_string
DIRECT_URL=your_neon_direct_connection_string
JWT_SECRET=your_secure_secret
FRONTEND_URL=https://juaconnect.vercel.app
```

### Deployment steps

1. Connect the GitHub repository to Render.
2. Create a Web Service.
3. Set the root directory to `api`.
4. Configure the build and start commands.
5. Add the required environment variables.
6. Deploy the service.
7. Verify that the API is accessible through its production URL.

Prisma migrations are applied during deployment using `npx prisma migrate deploy`.

---

## 4. Frontend Deployment – Vercel

The frontend is built with React, TypeScript and Vite.

### Deployment configuration

| Setting | Value |
|---|---|
| Platform | Vercel |
| Root directory | client |
| Framework preset | Vite |
| Build command | npm run build |
| Output directory | dist |

### Environment variable

Configure the production API URL in Vercel:

```env
VITE_API_URL=https://juaconnect-api-az2s.onrender.com
```

### Deployment steps

1. Import the GitHub repository into Vercel.
2. Set the root directory to `client`.
3. Select Vite as the framework preset.
4. Configure the build command and output directory.
5. Add the `VITE_API_URL` environment variable.
6. Deploy the frontend.
7. Test the deployed application and its connection to the backend.

### Client-side routing configuration

A Vercel rewrite was added in `client/vercel.json` to ensure that direct navigation and page refreshes work correctly with React Router.

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 5. Deployment Issues Resolved

Several issues were addressed during deployment and development.

### 5.1 Backend TypeScript build errors

The Render build initially encountered missing TypeScript type definitions for authentication dependencies.

**Resolution:** Added the required development dependencies:

- `@types/bcrypt`
- `@types/passport-jwt`

This allowed the backend TypeScript build to complete successfully.

### 5.2 Prisma database configuration

The production database required separate connection configurations for pooled application access and direct database operations.

**Resolution:** Configured `DATABASE_URL` and `DIRECT_URL` using the Neon connection strings.

### 5.3 Frontend page refresh errors

Direct navigation to frontend routes initially returned 404 errors on Vercel.

**Resolution:** Added a rewrite rule in `client/vercel.json` to redirect application routes to `index.html`, allowing React Router to handle navigation.

### 5.4 Frontend CSS production build error

The Vite production build encountered a Lightning CSS error caused by an invalid empty selector.

**Resolution:** Identified and corrected the CSS issue, then reran the production build successfully.

### 5.5 Production API connection

The frontend needed to communicate with the deployed backend rather than a local development server.

**Resolution:** Configured `VITE_API_URL` with the public Render API URL and configured the backend's `FRONTEND_URL` with the deployed Vercel domain.

---

## 6. Production Verification

After deployment, the following areas were checked:

- Frontend loads using the Vercel production URL.
- Backend is accessible using the Render production URL.
- Frontend routes work when opened directly or refreshed.
- Customer authentication and protected pages work.
- Hub browsing and booking workflows function.
- Booking conflicts are rejected by the backend.
- Saved hubs and customer booking records work.
- Operator dashboard functionality is accessible to authorized users.

---

## 7. Security and Configuration

- Environment files containing secrets are excluded from version control.
- JWT secrets are configured through Render environment variables.
- Database credentials are stored in the hosting provider's environment settings.
- Production frontend and backend URLs are configured separately.
- Authentication and role-based access control are enforced by the backend.

**Important:** Never publish production database credentials, JWT secrets or private environment variable values in this repository.
