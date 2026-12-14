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
   - `IMGBB_API_KEY` (ImgBB API key for admin image uploads)

3. Run the server:
   - Development: `npm run dev`
   - Production: `npm start`

### Initial Admin Provisioning

Public registration always creates `customer` accounts. To provision an initial `admin` account safely:

```bash
ADMIN_NAME="Store Admin" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="your-strong-password" npm run seed:admin
```

Or run `npm run seed:admin` interactively in a terminal. Duplicate email creation is refused, and passwords are never logged.

### Development Seed Data

To populate sample categories, active products, and inactive products (safe to run multiple times; never deletes existing records; disabled when `NODE_ENV=production`):

```bash
npm run seed:dev
```

## API Endpoints

### Health
- `GET /api/health` — Returns `{ "success": true, "message": "CDSP Shop API is running" }`

### Authentication
- `POST /api/auth/register` — Register a new customer account (sets HttpOnly JWT cookie)
- `POST /api/auth/login` — Authenticate and set HttpOnly JWT cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/auth/me` — Get the authenticated user's profile

### Admin Management (Admin role required)
- `GET /api/admin/products` — List active and inactive products with search, category, price, status, pagination, and sorting
- `GET /api/admin/categories` — List active and inactive categories with search, status, pagination, and sorting
- `GET /api/admin/customers` — List customer accounts (excluding password hashes) with search and pagination
- `GET /api/admin/customers/:id` — Get a single customer's details
- `PATCH /api/admin/customers/:id/status` — Activate or deactivate a customer account
- `POST /api/admin/upload-image` — Upload an image (`multipart/form-data`, field name `image`, max 32 MB) to ImgBB

#### Image Upload Example

Request:
```bash
curl -X POST http://localhost:5000/api/admin/upload-image \
  -H "Cookie: cdsp_token=<admin_jwt>" \
  -F "image=@/path/to/product.png"
```

Response (`200 OK`):
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "url": "https://i.ibb.co/example/product.png",
    "displayUrl": "https://i.ibb.co/example/product.png",
    "imageName": "product.png"
  }
}
```
