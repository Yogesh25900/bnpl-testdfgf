# Sajilo Kishta - BNPL Platform for Nepal

A unified Buy Now Pay Later (BNPL) platform designed for Nepal, removing fragmentation in current platforms like Foneloan.

## 🚀 Project Structure

```
sajilo-kishta/
├── docs/
│   └── phase1-auth-design.md    # Architecture & design document
├── backend/                      # NestJS REST API
│   ├── src/
│   ├── package.json
│   └── README.md
├── frontend/                     # React + Vite + TailwindCSS
│   ├── src/
│   ├── package.json
│   └── README.md
├── docker-compose.yml           # Local development stack
└── README.md
```

## 📋 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose (optional but recommended)

### Step 1: Start Infrastructure

Option A - Using Docker (Recommended):
```bash
docker-compose up -d
```

This starts:
- MySQL (port 3306)
- Redis (port 6379)
- Mailhog SMTP server (ports 1025, 8025)

Option B - Manual setup:
- Install MySQL 8.0+
- Install Redis 6.0+
- Email testing: Use Mailhog or any SMTP server

### Step 2: Backend Setup

```bash
cd backend

# Copy environment
cp .env.example .env

# Install dependencies
npm install

# Run migrations (if using TypeORM)
npm run migration:run

# Start development server
npm run dev
```

Backend runs on: `http://localhost:5001`

### Step 3: Frontend Setup

```bash
cd frontend

# Copy environment
cp .env.example .env

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on: `http://localhost:3000`

### Step 4: Test the System

1. Open `http://localhost:3000`
2. Click "Register"
3. Enter phone: `9841234567`
4. Check OTP in Mailhog: `http://localhost:8025` (or your email service)
5. Complete registration

## 🛠️ Development

### Backend Commands

```bash
cd backend

npm run dev              # Start dev server with hot reload
npm run build           # Build for production
npm run lint            # Run ESLint
npm run migration:generate  # Generate TypeORM migrations
npm run migration:run   # Run pending migrations
npm run migration:revert # Revert last migration
```

### Frontend Commands

```bash
cd frontend

npm run dev            # Start dev server
npm run build         # Build for production
npm run preview       # Preview production build locally
npm run lint          # Run ESLint
npm run type-check    # TypeScript type checking
```

## 🏗️ Architecture

### Phase 1: Authentication & User Management (CURRENT)

✅ OTP-based login/register
✅ JWT token management (access + refresh)
✅ Trust score system (0-100)
✅ KYC status tracking
✅ Rate limiting (phone, IP, device)
✅ Phone number normalization for Nepal
✅ Device fingerprinting

### Backend Stack
- **Framework**: NestJS
- **Database**: MySQL 8.0
- **Cache**: Redis
- **Email**: JSSMTP (Nodemailer)
- **Auth**: JWT + OTP

### Frontend Stack
- **Framework**: React 18
- **Build Tool**: Vite
- **State**: Zustand
- **HTTP Client**: Axios
- **Styling**: TailwindCSS
- **Routing**: React Router v6

## 📱 API Endpoints (Phase 1)

### Authentication
```
POST   /api/v1/auth/otp/request        # Request OTP
POST   /api/v1/auth/otp/verify         # Verify OTP + Login
POST   /api/v1/auth/register           # Register new user
POST   /api/v1/auth/email/login        # Email login (secondary)
POST   /api/v1/auth/refresh            # Refresh access token
POST   /api/v1/auth/logout             # Logout
```

## 🔒 Security Features

- OTP hashing (bcrypt)
- Rate limiting (Redis)
- JWT rotation
- HttpOnly secure cookies
- Device fingerprinting
- Phone number deduplication
- IP velocity checks

## 🧪 Testing OTP Flows

### Mock OTP Testing
Since we use JSSMTP, OTPs are sent to Mailhog.

1. Go to Mailhog UI: `http://localhost:8025`
2. Register/Login with phone number
3. Check incoming email for OTP
4. Copy and verify

### Production SMS
Replace JSSMTP with SMS gateway:
- Sparrow SMS (Nepal, ~Rs 0.25/SMS)
- Aakash SMS (Nepal)
- Twilio (international, USD billing)

## 📊 Database Schema

Key entities:
- `users` - User profiles with trust scores
- `otp_verifications` - OTP records (5min TTL)
- `refresh_tokens` - JWT refresh tokens
- `kyc_documents` - Document uploads
- (More in Phase 2)

## 🚧 Phase 2 (Not Yet)

- BNPL transaction engine
- Vendor QR integration
- eSewa/Khalti payment gateway
- Credit scoring algorithm
- Push notifications
- Admin analytics dashboard

## ⚠️ Important Notes

### Development
- All passwords and secrets are publicly visible in `.env.example` — fine for dev, MUST be changed in production
- MySQL data persists in Docker volumes
- Redis is in-memory (data lost on container restart)
- Mailhog emails are cleared on restart

### Production Checklist
- [ ] Use strong JWT secret
- [ ] Configure real SMS gateway
- [ ] Set up proper database backups
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS properly
- [ ] Set up monitoring and logging
- [ ] Use environment variables for all secrets
- [ ] Set NODE_ENV=production
- [ ] Configure rate limiting properly

## 📝 Documentation

- **Architecture**: See [docs/phase1-auth-design.md](docs/phase1-auth-design.md)
- **Backend**: See [backend/README.md](backend/README.md)
- **Frontend**: See [frontend/README.md](frontend/README.md)

## 🆘 Troubleshooting

### MySQL Connection Error
```bash
# Check if MySQL is running
docker ps | grep mysql

# View logs
docker logs sajilo-kishta-mysql
```

### Redis Connection Error
```bash
# Check if Redis is running
docker ps | grep redis

# Test connection
redis-cli ping
```

### OTP Not Received
1. Check Mailhog: `http://localhost:8025`
2. Check backend logs for SMTP errors
3. Verify SMTP_HOST in `.env`

### Frontend Can't Reach Backend
1. Ensure backend is running: `http://localhost:5001/api/v1/health`
2. Check CORS settings in backend
3. Verify `VITE_API_BASE_URL` in frontend `.env`

## 📞 Support

For issues, check:
1. Backend logs: `npm run dev` terminal
2. Frontend console: Browser DevTools
3. Database: MySQL command line
4. Cache: `redis-cli`

## 📄 License

MIT
