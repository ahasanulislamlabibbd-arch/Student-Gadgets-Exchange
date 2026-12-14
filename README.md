# Campus Gadget Hub – Student Gadget Exchange & Management System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) campus marketplace enabling university and college students to **buy, sell, exchange, and donate** electronics within a verified student community.

## Architecture & Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Lucide React, Recharts, Axios
- **Backend**: Node.js, Express.js, JWT Authentication, bcryptjs, Multer image uploads, Helmet, Rate Limiting
- **Database**: MongoDB with Mongoose ODM across 10 collections (`Users`, `Gadgets`, `Categories`, `ExchangeRequests`, `Messages`, `Conversations`, `Wishlists`, `Transactions`, `Notifications`, `Reports`)

## Key Features

- **Home & Discovery**: Hero search, 9 gadget categories, featured gadgets, recently added gadgets, recently viewed tray, testimonials, and dark/light theme toggle.
- **Authentication & Trust**: Student registration with profile photo, JWT login, email verification code flow, forgot/reset password flow, and admin-approved Verified Student badges.
- **Gadget Marketplace**: Search, category/price/condition/university/listing-type filters, sorting, grid/list toggle, and side-by-side gadget comparison (up to 3 items).
- **Buy, Donate & Exchange Workflows**: Direct campus purchase or donation claim with transaction history, plus a full Gadget-for-Gadget Exchange Request state machine (`Pending`, `Accepted`, `Rejected`, `Completed`, `Cancelled`).
- **Messaging & Notifications**: Student-to-student conversation threads with unread indicators, timestamps, and an interactive notification center.
- **Dashboards**:
  - **Student Dashboard**: KPI metrics, Recharts area/pie/bar analytics, recent activities, and listing expiry renewal.
  - **Admin Dashboard**: Role-protected moderation panel to verify/suspend students, approve/reject/feature listings, manage categories, resolve safety reports, and inspect platform analytics.

## Project Structure

```text
campus-gadget-hub/
├── client/                 # React + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/     # Navbar, Footer, GadgetCard, CompareModal, ProtectedRoute
│   │   ├── context/        # AuthContext, ThemeContext, ToastContext, CompareContext
│   │   ├── pages/          # Home, Marketplace, GadgetDetails, AddGadget, Exchanges, Dashboard, Profile, Messages, Admin, Auth pages
│   │   └── services/       # Axios API client & media helpers
│   └── .env.example
├── server/                 # Node.js + Express + Mongoose API
│   ├── src/
│   │   ├── config/         # MongoDB connection (with optional in-memory fallback for dev)
│   │   ├── middleware/     # JWT auth, RBAC, Multer image validation
│   │   ├── models/         # 10 Mongoose schemas
│   │   ├── routes/         # Modular REST API routers
│   │   └── seed/           # Demo dataset & SVG gadget assets
│   ├── tests/              # Automated API integration tests
│   └── .env.example
└── README.md
```

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ and npm
- MongoDB (local `mongod` or MongoDB Atlas URI). *For local development without a running MongoDB daemon, set `USE_IN_MEMORY_DB=true` in `server/.env`.*

### 2. Configure Environment Variables

Copy the example environment files:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server/.env` as needed (`MONGO_URI`, `JWT_SECRET`, `PORT`).

### 3. Install Dependencies

```powershell
cd campus-gadget-hub
npm --prefix server install
npm --prefix client install
```

### 4. Run the Application

Start the backend API (automatically seeds demo data if the database is empty):

```powershell
npm --prefix server run dev
```

In a second terminal, start the React frontend:

```powershell
npm --prefix client run dev
```

Open `http://localhost:5173` in your browser.

### 5. Run Backend Integration Tests

```powershell
npm --prefix server test
```

## Sample Demo Accounts

On first startup, the backend seeds 9 categories, 11 gadgets, exchange requests, conversations, notifications, a transaction, and a moderation report:

| Role | Email | Password | Status |
| :--- | :--- | :--- | :--- |
| Verified Student | `alex.rivera@stanford.edu` | `Student123!` | Verified |
| Verified Student | `maya.lin@mit.edu` | `Student123!` | Verified |
| Unverified Student | `liam.patel@berkeley.edu` | `Student123!` | Pending Verification |
| Platform Admin | `admin@campusgadgethub.edu` | `Admin123!` | Admin |
