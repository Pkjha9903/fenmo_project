# Full-Stack Expense Tracker

A minimal, production-quality full-stack Expense Tracker application. 
Features a simple, robust backend with RESTful API and a polished React frontend.

## 🚀 Quick Start

### 1. Backend Setup
The backend runs on Node.js + Express and uses SQLite for persistence.

```bash
cd backend
npm install
# Run the development server
npx ts-node index.ts
```
The API will be available at `http://localhost:3001`.

### 2. Frontend Setup
The frontend runs on React + Vite.

```bash
cd frontend
npm install
# Run the development server
npm run dev
```
The frontend will be accessible at `http://localhost:5173`.

## 🧠 Design Decisions & Trade-offs

### Storage (SQLite)
I chose **SQLite** natively via `sqlite` driver. It provides reliable, persistent storage with minimal setup and no external database daemon required. It is perfect for a local application or minimal deployed instance.

### Idempotency
To handle edge cases like duplicate submissions during network retries or double clicks, the frontend generates a `UUID` per request and sends it as an `Idempotency-Key` header. 
The backend enforces uniqueness on this key at the database level (`idempotencyKey TEXT UNIQUE`). If a duplicate request is received, the backend simply returns the previously created expense, keeping the operation completely idempotent.

### Money Handling
Amounts are strictly handled as integer paise/cents in the backend. 
- A user enters `150.00` in the frontend UI.
- The frontend multiplies it by `100` and submits `15000` to the backend.
- The backend stores `15000` (integer), completely sidestepping floating point precision issues.
- The frontend divides it by `100` for display.

### Trade-offs
- Used raw `sqlite` instead of Prisma/ORM to avoid local engine/cache permission issues on Windows machines, ensuring a smoother setup and less overhead.
- Simple state management with React hooks instead of Zustand/Redux since the state is minimal.

### What I'd Improve Given More Time
- Implement a dedicated caching layer for data (e.g. Redis).
- Add full test coverage using Vitest/Jest for the frontend and Supertest for the API.
- Add pagination for the `GET /expenses` endpoint as the dataset grows.
- Optimistic UI updates to make the frontend feel even snappier.
- Proper containerization (Docker) to streamline deployment.

## 🌐 Deployment
To deploy this application, I recommend the following setup:
- **Backend**: Render, Railway, or Heroku. SQLite can be used if a persistent disk is attached, or you can switch the SQLite driver to PostgreSQL by updating the query syntax and using a managed Postgres database.
- **Frontend**: Vercel, Netlify, or Cloudflare Pages.

For local viewing, follow the Quick Start guide.
