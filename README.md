# CDSP Shop Server

Backend API for **CDSP Shop**, a full-stack e-commerce application built with Node.js (ES Modules), Express 5, MongoDB/Mongoose, JWT authentication, and Zod validation.

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB + Mongoose
- **Authentication:** JWT (`jsonwebtoken`) + `bcryptjs`
- **Validation:** Zod
- **Security:** Helmet, CORS

## Project Structure

```text
src/
├── config/
│   └── db.js
├── controllers/
│   └── auth.controller.js
├── middleware/
│   ├── auth.middleware.js
│   └── error.middleware.js
├── models/
│   └── user.model.js
├── routes/
│   ├── auth.routes.js
│   └── health.routes.js
├── services/
│   └── auth.service.js
├── utils/
│   └── appError.js
├── validators/
│   └── auth.validator.js
└── app.js
index.js
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example` and fill in your values:
   ```bash
   cp .env.example .env
   ```

   Environment variables:
   - `PORT` (default: `5000`)
   - `CLIENT_URL` (default: `http://localhost:3000`)
   - `MONGODB_URI` (MongoDB connection string)
   - `JWT_SECRET` (secret key for signing JWT access tokens)

3. Run the server:
   - Development: `npm run dev`
   - Production: `npm start`

## API Endpoints

### Health
- `GET /api/health` — Returns `{ "success": true, "message": "CDSP Shop API is running" }`

### Authentication
- `POST /api/auth/register` — Register a new customer account
- `POST /api/auth/login` — Authenticate and receive a JWT access token
- `GET /api/auth/me` — Get the authenticated user's profile (`Authorization: Bearer <token>`)
