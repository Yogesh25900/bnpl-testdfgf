# Sajilo Kishta Frontend

React + Vite + TailwindCSS frontend for BNPL Platform in Nepal.

## Quick Start

### Prerequisites
- Node.js 18+
- Backend running on `http://localhost:5001`

### Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Update `.env` if needed (default values point to localhost:5001)

4. Start development server:
```bash
npm run dev
```

The app will run on `http://localhost:3000`

## Project Structure

```
src/
├── api/                 # API client and endpoints
├── components/          # Reusable React components
├── hooks/              # Custom React hooks
├── pages/              # Page components (Login, Register, Dashboard)
├── store/              # Zustand state management
├── App.tsx             # Main app with routing
├── main.tsx            # Entry point
└── index.css           # TailwindCSS styles
```

## Features Implemented

### Pages
- **Login** - OTP-based login with phone verification
- **Register** - Multi-step registration (phone → OTP → details)
- **Dashboard** - Protected page showing user profile and trust score

### Components
- **PhoneInput** - Nepal phone number input with +977 prefix
- **OTPInput** - 6-digit OTP input with paste support
- **ProtectedRoute** - Guards dashboard from unauthenticated access

### Authentication
- OTP-based login/registration
- JWT access tokens + refresh tokens
- Local storage persistence
- Automatic token refresh on 401
- HttpOnly cookie support

## API Integration

### Base URL
`http://localhost:5001/api/v1`

### Endpoints Used
- `POST /auth/otp/request` - Request OTP
- `POST /auth/otp/verify` - Verify OTP and login
- `POST /auth/register` - Create new account
- `POST /auth/logout` - Logout

## Development

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
```

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool
- **TypeScript** - Type safety
- **React Router** - Navigation
- **Zustand** - State management
- **Axios** - HTTP client
- **TailwindCSS** - Styling

## Notes

- Device ID is stored in localStorage for device fingerprinting
- Tokens are stored in localStorage (consider moving to secure cookies in production)
- All API errors have custom error messages mapped
- OTP auto-verifies when 6 digits are entered
- Phone numbers are normalized to +977 format on display
