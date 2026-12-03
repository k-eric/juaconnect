# JuaConnect
### Shared Solar Microgrid & Clean Energy Hub Booking Platform

JuaConnect is a web-based platform that connects users to shared solar energy hubs, making clean and reliable energy services easier to discover, access and manage.

The project addresses the challenges faced by small businesses, students and artisans who need affordable access to reliable electricity.

JuaConnect supports **Sustainable Development Goal 7 (Affordable and Clean Energy)**.

## Live Application

- **Frontend:** https://juaconnect.vercel.app/
- **Backend API:** https://juaconnect-api-az2s.onrender.com
- **GitHub Repository:** https://github.com/k-eric/juaconnect

## Key Features

### Customer Features
- User registration and secure login.
- Browse and explore available energy hubs.
- View hub equipment, capacity and tariffs.
- Save preferred energy hubs.
- Estimate energy costs using the tariff calculator.
- Reserve equipment bays for selected time slots.
- View booking history and booking status.
- Submit and track portable battery loan requests.

### Operator Features
- Operator dashboard.
- Manage energy hubs and equipment.
- Manage equipment bay capacity and tariffs.
- Review and manage bookings.
- Manage battery loan requests and their statuses.

### Advanced Feature
**Weekly Capacity and Booking Calendar**

A visual weekly calendar that allows operators to monitor equipment availability, capacity and scheduled bookings across the week.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT and bcrypt |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon |

## System Architecture

The application uses a client-server architecture.

- The React frontend communicates with the NestJS backend through API requests.
- The backend handles authentication, business logic and application operations.
- Prisma manages database access.
- PostgreSQL stores application data.

## Project Structure

```text
juaconnect/
├── api/
│   ├── prisma/
│   ├── src/
│   ├── test/
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.tsx
│   ├── index.html
│   └── package.json
│
├── README.md
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- PostgreSQL database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/k-eric/juaconnect.git
cd juaconnect
```

### 2. Set up the backend

```bash
cd api
npm install
```

Create an `.env` file in the `api` directory and configure:

```env
DATABASE_URL="your_postgresql_connection_string"
DIRECT_URL="your_direct_database_connection_string"
JWT_SECRET="your_secure_secret"
FRONTEND_URL="http://localhost:5173"
```

Run database migrations:

```bash
npx prisma migrate dev
```

Start the backend:

```bash
npm run start:dev
```

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file in the `client` directory:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

Open the local development URL displayed by Vite in your browser.

## Booking Validation

JuaConnect includes booking validation to protect shared equipment resources.

The booking system checks:
- Equipment availability.
- Conflicting time-slot reservations.
- Available equipment bay capacity.
- Applicable tariffs and estimated booking costs.

These checks help prevent overlapping reservations and capacity overbooking.

## Security

- JWT-based authentication.
- Password hashing using bcrypt.
- Protected application routes.
- Role-based access controls for operator functionality.

## Screenshots

Application screenshots will be added here to demonstrate:

1. Homepage.
2. Energy hub exploration.
3. Hub details and equipment booking.
4. Tariff calculator.
5. Battery loan interface.
6. Operator dashboard.
7. Weekly capacity calendar.

## Project Objective

JuaConnect demonstrates how digital technology can support shared renewable energy infrastructure by improving access, resource management and service booking.

The project contributes towards the goal of making affordable and clean energy more accessible.

## License

This project was developed for academic capstone purposes.