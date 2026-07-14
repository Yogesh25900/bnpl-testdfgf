# Sajilo Kishta Backend

Authentication and User Management System for BNPL Platform in Nepal.

## Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Redis 6.0+

### Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Update `.env` with your configuration

4. Run database migrations:
```bash
npm run migration:run
```

5. Start development server:
```bash
npm run dev
```

The server will run on `http://localhost:5001`

## API Endpoints

### Authentication

**Request OTP**
```
POST /api/v1/auth/otp/request
Content-Type: application/json

{
  "phone": "9841234567"
}
```

**Login/Register with OTP**
```
POST /api/v1/auth/otp/verify
Content-Type: application/json

{
  "phone": "9841234567",
  "otp": "123456",
  "device_id": "optional-device-id"
}
```

**Register New User**
```
POST /api/v1/auth/register
Content-Type: application/json

{
  "phone": "9841234567",
  "otp": "123456",
  "full_name": "John Doe",
  "email": "john@example.com",
  "device_id": "optional-device-id"
}
```

**Login with Email (Secondary)**
```
POST /api/v1/auth/email/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "secure-password"
}
```

**Refresh Token**
```
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refresh_token": "refresh-token-from-login"
}
```

**Logout**
```
POST /api/v1/auth/logout
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "refresh_token": "refresh-token"
}
```

## Architecture

- **NestJS**: Framework
- **TypeORM**: Database ORM
- **JWT**: Token-based authentication
- **Redis**: OTP and rate limiting
- **Nodemailer**: Email/SMTP service
- **Bcryptjs**: Password hashing

## Security Features

- OTP hashing (bcrypt)
- Rate limiting (phone, IP, device)
- JWT with rotation
- HttpOnly secure cookies
- Phone number normalization
- Device fingerprinting

## Database Schema

- `users` - User profiles
- `otp_verifications` - OTP records
- `refresh_tokens` - JWT refresh tokens
- (More entities coming in Phase 2)

## Development

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run lint         # Run ESLint
npm run migration:generate  # Generate migrations
```

## Notes

- OTP sent via JSSMTP (configure SMTP_HOST for email service)
- Replace with SMS gateway (Sparrow, Aakash) in production
- Redis is primary, MySQL is fallback for OTP
- All times in UTC
