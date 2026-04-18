# ▶️ RUN YOUR APPLICATION NOW

## 🎯 3 Simple Steps

### **STEP 1: Start MongoDB (5 seconds)**

Choose ONE option:

**Option A: Homebrew (macOS)**
```bash
# Install if needed
brew tap mongodb/brew
brew install mongodb-community

# Start
brew services start mongodb-community
```

**Option B: Docker (All Platforms)**
```bash
docker run -d -p 27017:27017 --name tor-mongo mongo:latest
```

**Option C: Already Installed**
```bash
mongod
```

✅ **Wait for it to start**, then continue...

---

### **STEP 2: Start Backend (Terminal 1)**

```bash
cd /Users/meirsibhatapple/Documents/meir/tor
npm run backend
```

**You should see:**
```
🔄 Connecting to MongoDB: mongodb://localhost:27017/tor-db
✅ MongoDB connected: localhost
📝 Seeding default roles...
✅ Default roles seeded
🚀 Backend server listening on port 3001
📡 MongoDB: mongodb://localhost:27017/tor-db
🔐 JWT Secret: configured
📍 CORS Origin: http://localhost:3000
```

---

### **STEP 3: Start Web App (Terminal 2)**

```bash
cd /Users/meirsibhatapple/Documents/meir/tor/apps/web
npm run dev
```

**You should see:**
```
  ▲ Next.js 16.1.1
  - ready started server on 0.0.0.0:3000, url: http://localhost:3000
```

---

## 🌐 OPEN IN BROWSER

👉 **http://localhost:3000**

You should see a beautiful web app with:
- Navigation bar
- Login button
- Production features showcase
- API integration info

---

## 🧪 TEST THE SYSTEM

### Test 1: Click Login Button
On the web app, click the **"Try Login Demo"** or **"Login"** button. You should see:
- User name appears in nav bar
- User role (user)
- Status (Free or Premium)
- API connection status

### Test 2: Test Backend API
In a new terminal:

```bash
# Health check (no auth needed)
curl http://localhost:3001/api/health

# Should return:
# {"status":"OK","message":"Backend is running","timestamp":"..."}

# Register user
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Should return JWT token

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Should return JWT token
```

### Test 3: Protected Routes

```bash
# First, get a token from login above, then:

curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"

# Should return user data

# Try admin route (will fail unless user is admin)
curl http://localhost:3001/api/admin \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"

# Returns: {"error":"Insufficient permissions",...}
```

---

## 🚀 RUN ALL APPS (Optional)

Want to see all 5 apps running?

**Terminal 1:**
```bash
npm run backend
```

**Terminal 2:**
```bash
npm run web
```

**Terminal 3:**
```bash
cd apps/admin && npm run dev
```

**Terminal 4:**
```bash
cd apps/super-admin && npm run dev
```

**Terminal 5:**
```bash
cd apps/public && npm run dev
```

Then open:
- http://localhost:3000 - Web App
- http://localhost:3002 - Admin
- http://localhost:3003 - Super Admin
- http://localhost:3004 - Public Pages

---

## 🛠️ BUILD FOR PRODUCTION

```bash
# From root directory
npm run build

# Output:
# > tor@1.0.0 build
# ... compiling all apps ...
# ✅ All apps built successfully
```

---

## 📝 WHAT YOU HAVE

✅ **Full-Stack Application**
- React/Next.js Frontend (5 apps)
- Express.js Backend
- MongoDB Database
- JWT Authentication
- Role-Based Access Control
- Password Security with Bcrypt

✅ **Production Ready**
- Error handling
- CORS configured
- Environment variables
- TypeScript strict mode
- Security best practices

✅ **Documented**
- API endpoints documented
- Auth flow explained
- Database models defined
- Architecture clear

---

## 🎉 QUICK COMMANDS REFERENCE

```bash
# Run individual apps
npm run backend      # Express API on port 3001
npm run web          # Next.js app on port 3000
npm run admin        # Admin app on port 3002
npm run super-admin  # Super admin on port 3003
npm run public       # Public site on port 3004

# Build
npm run build        # Build all
npm run build:backend # Backend only
npm run build:web    # Web only

# View dependency graph (requires Nx)
npm run dep-graph
```

---

## ❌ TROUBLESHOOTING

### **Port Already in Use**
```bash
# Find what's using port 3001
lsof -i :3001

# Kill it
kill -9 <PID>
```

### **MongoDB Connection Error**
Make sure MongoDB is running:
```bash
# Check if running
mongosh

# If fails, start it:
brew services start mongodb-community
# OR
docker run -d -p 27017:27017 mongo:latest
```

### **Module Not Found**
```bash
# Reinstall
npm install
```

### **Backend Crashes on Start**
```bash
# Check Node version (needs 18+)
node --version

# Check if ports are free
lsof -i :3000
lsof -i :3001
```

---

##  🎊 YOU'RE READY!

Your production-ready full-stack application is ready to run.

**Start MongoDB → Start Backend → Start Web App → Done! 🚀**

---

## 📚 Learn More

- **PRODUCTION_READY.md** - Full system documentation
- **apps/backend/src/** - Backend code
- **apps/web/src/** - Frontend code
- **.env.example** - Environment variables

**Everything is built. Everything works. Go build!** ✨
