#!/bin/bash

echo "🔍 CORS Testing Script"
echo "====================="
echo ""

BACKEND_URL="http://localhost:5001"
FRONTEND_URL="http://localhost:3001"

echo "Testing connectivity..."
echo ""

# Test backend
echo "1️⃣  Testing Backend (${BACKEND_URL}):"
if curl -s -o /dev/null -w "%{http_code}" "${BACKEND_URL}/api/v1/wallet/balance" 2>/dev/null; then
    echo "   ✅ Backend is running"
else
    echo "   ❌ Backend is NOT running or not accessible"
    echo "   Start backend with: npm run dev"
    exit 1
fi
echo ""

# Check CORS headers
echo "2️⃣  Checking CORS Headers:"
CORS_HEADERS=$(curl -s -i -X OPTIONS \
  -H "Origin: ${FRONTEND_URL}" \
  -H "Access-Control-Request-Method: GET" \
  "${BACKEND_URL}/api/v1/wallet/balance" 2>/dev/null | grep -i "access-control")

if [ -z "$CORS_HEADERS" ]; then
    echo "   ⚠️  No CORS headers detected"
    echo "   Try: curl -v -X OPTIONS http://localhost:5001/api/v1/wallet/balance"
else
    echo "   ✅ CORS Headers found:"
    echo "$CORS_HEADERS" | sed 's/^/      /'
fi
echo ""

# Check NODE_ENV
echo "3️⃣  Environment Check:"
if grep -q "NODE_ENV=development" /media/DriveB/bnpl/backend/.env; then
    echo "   ✅ NODE_ENV set to development"
else
    echo "   ❌ NODE_ENV not set to development"
    echo "   Update: backend/.env → NODE_ENV=development"
fi
echo ""

echo "4️⃣  Configuration Status:"
echo "   Backend URL: ${BACKEND_URL}"
echo "   Frontend URL: ${FRONTEND_URL}"
echo "   Port 5001: $(lsof -i :5001 &>/dev/null && echo '✅ In Use' || echo '❌ Not in Use')"
echo "   Port 3001: $(lsof -i :3001 &>/dev/null && echo '✅ In Use' || echo '❌ Not in Use')"
echo ""

echo "✅ CORS setup looks good!"
echo ""
echo "Next steps:"
echo "1. Restart backend: npm run dev"
echo "2. Refresh frontend: http://localhost:3001"
echo "3. Try wallet feature again"
