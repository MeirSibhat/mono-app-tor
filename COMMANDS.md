# 📝 Command Reference

## 🚀 START APPLICATIONS

```bash
# Backend API (Express)
npm run backend          # Starts on port 3001

# Web Application (Next.js)
npm run web             # Starts on port 3000

# Admin Dashboard
npm run admin           # Starts on port 3002

# Super Admin Panel
npm run super-admin     # Starts on port 3003

# Public Pages
npm run public          # Starts on port 3004

# All together (requires MongoDB)
npm run dev             # Runs backend & web in background
```

## 🔨 BUILD APPLICATIONS

```bash
# Build backend
npm run build:backend   # Compiles TypeScript

# Build web app
npm run build:web       # Next.js build

# Build admin
npm run build:admin     # Next.js build

# Build super-admin
npm run build:super-admin

# Build public
npm run build:public

# Build everything
npm run build           # All apps
```

## 🧪 TEST COMMANDS

```bash
# Backend health check (requires backend running)
curl http://localhost:3001/api/health

# Backend info
curl http://localhost:3001/api/info

# Register user (requires MongoDB)
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Login (requires MongoDB)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get current user (requires token)
curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Try admin route
curl http://localhost:3001/api/admin \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🗄️ DATABASE COMMANDS

```bash
# Start MongoDB (macOS with Homebrew)
brew services start mongodb-community
brew services stop mongodb-community
brew services status mongodb-community

# Start MongoDB (Docker)
docker run -d -p 27017:27017 --name tor-mongo mongo:latest
docker stop tor-mongo
docker rm tor-mongo

# Connect to MongoDB shell
mongosh mongodb://localhost:27017/tor-db
```

## 📊 UTILITY COMMANDS

```bash
# View dependency graph
npm run dep-graph

# Check Node version
node --version          # Should be 22.x

# Check npm version
npm --version           # Should be 10.x

# List installed packages
npm ls

# Check for vulnerabilities
npm audit

# Fix vulnerabilities (auto)
npm audit fix

# Reinstall all dependencies
rm -rf node_modules package-lock.json
npm install
```

## 🔧 DEVELOPMENT COMMANDS

```bash
# View what's running on port 3000
lsof -i :3000

# View what's running on port 3001
lsof -i :3001

# Kill process on port 3000
kill -9 $(lsof -t -i :3000)

# Kill process on port 3001
kill -9 $(lsof -t -i :3001)

# View environment variables
cat .env.local

# Edit environment variables
nano .env.local
# OR
vim .env.local
```

## 📚 FILE LOCATIONS

```bash
# Backend source
apps/backend/src/main.ts          # Entry point
apps/backend/src/routes/auth.ts   # Auth routes
apps/backend/src/middleware/      # Auth middleware
apps/backend/src/models/          # Database models
apps/backend/src/db/connect.ts    # MongoDB connection

# Frontend source
apps/web/src/pages/index.tsx      # Web app home
apps/admin/src/pages/index.tsx    # Admin home
apps/super-admin/src/pages/...    # Super admin home

# Configuration
.env.example                      # Environment template
.env.local                        # Development env
.env.production                   # Production env (create if needed)

# Documentation
PRODUCTION_READY.md               # Full docs
RUN_NOW.md                        # Quick start
STATUS_REPORT.txt                 # This report
COMMANDS.md                       # This file
```

## 🎯 QUICK SETUP FLOW

```bash
# 1. Install dependencies (if not done)
npm install

# 2. Start MongoDB
brew services start mongodb-community

# 3. Start backend (Terminal 1)
npm run backend

# 4. Start web app (Terminal 2)
npm run web

# 5. Open browser
open http://localhost:3000

# 6. Test health (Terminal 3)
curl http://localhost:3001/api/health
```

## 🚨 TROUBLESHOOTING COMMANDS

```bash
# Reset Nx cache
npx nx reset

# Clear npm cache
npm cache clean --force

# Reinstall everything
rm -rf node_modules package-lock.json dist
npm install

# Check MongoDB connection
mongosh mongodb://localhost:27017/tor-db
  # Then type: exit

# View running processes
ps aux | grep node

# Find MongoDB process
ps aux | grep mongod

# Kill all Node processes
pkill -f node

# Kill MongoDB
pkill mongod
```

## 📦 DEPLOYMENT COMMANDS

```bash
# Build for production
npm run build

# Start production backend (requires Node)
node dist/out-tsc/apps/backend/src/main.js

# Compile TypeScript only
npm run build:backend

# Create production env
cp .env.example .env.production
# Then edit with production values
```

## 🔐 SECURITY COMMANDS

```bash
# Generate strong JWT secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Check password hashing
# (Used automatically by Bcryptjs)

# View auth middleware
cat apps/backend/src/middleware/auth.ts

# Check CORS configuration
grep -r "CORS_ORIGIN" apps/backend/
```

## 📈 MONITORING COMMANDS

```bash
# Check backend health
curl http://localhost:3001/api/health

# Check backend info
curl http://localhost:3001/api/info

# Monitor logs (if running)
tail -f backend.log

# Check MongoDB connection
mongosh mongodb://localhost:27017
  # Type: show dbs
  # Type: use tor-db
  # Type: db.users.find()
  # Type: exit
```

---

**All commands are ready to use!** 🚀
