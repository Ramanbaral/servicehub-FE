# ServiceHub

A modern service booking and administration web application built with React 19, TypeScript, TanStack Router, Tailwind CSS v4, and a centralized Axios API layer integrated with FastAPI backend.

Live: [https://servicehub12.netlify.app/login](https://servicehub12.netlify.app)

Test Credentials: 
   Role: Customer
   email: test@test.com
   password: password 

   Role: Admin
   email: admin@admin.com
   password: admin123

---

## Features

### Customer Portal
- **Authentication**: Sign in, customer account registration, persistent `HttpOnly` JWT cookie session handling, and sign out.
- **Dashboard (`/dashboard`)**: Live booking summary metrics, recent orders table, quick booking modal, and eligible booking cancellation (`PENDING` / `CONFIRMED`).
- **Service Catalog (`/services`, `/services/$serviceId`)**: Search, category filter, price range filter (`min_price`, `max_price`), availability toggle, sorting, URL-synced pagination, and full service detail views.
- **My Bookings (`/bookings`, `/bookings/$bookingId`)**: Status-tabbed booking history (`ALL`, `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), sorting, pagination, detailed order modal/page, and cancellation confirmation.
- **Profile (`/profile`)**: Authenticated user account summary synced from `GET /api/v1/auth/me`.

### Admin Portal
- **Role-Based Access Control (`/admin`)**: Protected by `/api/v1/auth/me` and `/api/v1/auth/admin-check` (`ADMIN` role required).
- **Admin Overview (`/admin`)**: Booking status distribution, catalog snapshot, KPI cards, and quick booking status transitions.
- **Service Management (`/admin/services`)**: Create, edit, delete, filter, sort, and toggle active status (`PATCH /api/v1/services/{service_id}/toggle-active`) for services.
- **Booking Management (`/admin/bookings`)**: Filter all customer bookings by status, scheduled date (`date_from`/`date_to`), and search; inspect customer details; and transition booking states (`PENDING` → `CONFIRMED` → `IN_PROGRESS` → `COMPLETED`, or `CANCELLED`).
- **Active Booking Customers (`/admin/users`)**: Customer activity overview derived from admin booking records.

---

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite 8
- **Routing**: TanStack Router (file-based routing with code splitting)
- **HTTP Client**: Axios (centralized instance, interceptors, error normalization)
- **Forms & Validation**: React Hook Form + Zod (`@hookform/resolvers`)
- **UI & Styling**: Tailwind CSS v4, shadcn (`base-nova`) / Base UI (`@base-ui/react`), Lucide Icons
- **Notifications**: `react-hot-toast`
- **Date Utilities**: `date-fns`, `react-day-picker`

---

## Project Structure

```text
src/
├── components/
│   ├── admin/
│   │   └── service-form-dialog.tsx      # Create / edit service dialog
│   ├── bookings/
│   │   └── create-booking-modal.tsx     # Schedule a service booking modal
│   └── ui/                              # Reusable UI primitives
├── lib/
│   ├── api/
│   │   ├── client.ts                    # Centralized Axios instance & interceptors
│   │   ├── errors.ts                    # ApiError normalization & 422 field mapper
│   │   ├── types.ts                     # TypeScript contracts from OpenAPI 3.1.0
│   │   ├── auth.api.ts                  # /api/v1/auth/* endpoints
│   │   ├── services.api.ts              # /api/v1/services/* endpoints
│   │   ├── bookings.api.ts              # /api/v1/bookings/* endpoints
│   │   ├── admin-bookings.api.ts        # /api/v1/admin/bookings/* endpoints
│   │   ├── health.api.ts                # /api/v1/ & /api/v1/health endpoints
│   │   └── index.ts                     # Barrel exports
│   ├── admin.ts                         # Admin domain adapters & status state machine
│   ├── auth.ts                          # Reactive cookie auth store & useAuth hook
│   ├── bookings.ts                      # Customer service & booking domain adapters
│   ├── format.ts                        # Currency formatting utilities
│   ├── schemas.ts                       # Zod schemas for API parsing & forms
│   └── utils.ts                         # Shared className helper
├── routes/
│   ├── __root.tsx                       # Root outlet, Toaster, TanStack Devtools
│   ├── index.tsx                        # Landing entry page (/)
│   ├── _auth/
│   │   ├── login.tsx                    # /login
│   │   └── register.tsx                 # /register
│   ├── _customer.tsx                    # Customer layout & auth guard
│   ├── _customer/
│   │   ├── dashboard.tsx                # /dashboard
│   │   ├── profile.tsx                  # /profile
│   │   ├── services/
│   │   │   ├── index.tsx                # /services
│   │   │   └── $serviceId.tsx           # /services/$serviceId
│   │   └── bookings/
│   │       ├── index.tsx                # /bookings
│   │       └── $bookingId.tsx           # /bookings/$bookingId
│   ├── admin.tsx                        # Admin layout & RBAC guard
│   └── admin/
│       ├── index.tsx                    # /admin
│       ├── services.tsx                 # /admin/services
│       ├── bookings.tsx                 # /admin/bookings
│       └── users.tsx                    # /admin/users
├── main.tsx                             # App entry & Axios interceptor setup
├── router.tsx                           # TanStack Router instance
├── routeTree.gen.ts                     # Auto-generated route tree
└── styles.css                           # Tailwind CSS v4 configuration
```

---

## Prerequisites

- **Node.js** 20+ and **npm**
- Running **ServiceHub FastAPI** backend (default expected at `http://localhost:8000`)

---

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | Explicit backend origin or `/api/v1` base URL (e.g. `http://localhost:8000/api/v1`). Leave unset in local development to use the Vite dev proxy. |
| `VITE_DEV_API_PROXY` | `http://localhost:8000` | Target backend URL used by Vite's `/api/v1` dev proxy when `VITE_API_BASE_URL` is unset. |
| `VITE_API_TIMEOUT_MS` | `15000` | Axios request timeout in milliseconds. |

> **Note on Cookies in Development**: Leaving `VITE_API_BASE_URL` unset routes API requests through Vite's same-origin proxy (`/api/v1` → `http://localhost:8000`), ensuring `HttpOnly` JWT cookies work without cross-origin cookie restrictions.

---

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the development server**

   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000`.

3. **Typecheck & build for production**

   ```bash
   npx tsc --noEmit
   npm run build
   ```

4. **Preview the production build**

   ```bash
   npm run preview
   ```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the built production bundle locally |
| `npm run generate-routes` | Regenerate `src/routeTree.gen.ts` with TanStack Router CLI |
| `npx tsc --noEmit` | Run strict TypeScript type checks |
