# 🎯 START HERE - Tor Monorepo

Welcome! Your complete Tor Monorepo application is ready to use. Follow this guide to get started.

## ⚡ 3-Step Quick Start

### 1️⃣ Install Dependencies
```bash
npm install
```

### 2️⃣ Start All Applications
```bash
npm run start:all
```

### 3️⃣ Open Your Browser
- **Web App**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Admin Dashboard**: http://localhost:3002
- **Super Admin**: http://localhost:3003
- **Public Pages**: http://localhost:3004

**That's it! 🎉 All 5 applications are now running!**

---

## 📦 What's Included

| Application | Port | Purpose | Type |
|------------|------|---------|------|
| 🌐 Web | 3000 | Main web app | Next.js |
| ⚙️ Backend | 3001 | REST API | Express |
| 👨‍💼 Admin | 3002 | Admin dashboard | Next.js |
| 👑 Super Admin | 3003 | System admin panel | Next.js |
| 🌍 Public | 3004 | Public pages | Next.js |

Plus: **Shared Library** for common utilities and types

---

## 🚀 Common Commands

```bash
# Start all apps
npm run start:all

# Start individual apps
npm run start:web
npm run start:backend
npm run start:admin
npm run start:super-admin
npm run start:public

# Build apps
npm run build:all
npm run build:web

# Other commands
npm run lint
npm run test
npm run dep-graph
```

---

## 📚 Documentation

Read these files for detailed information:

1. **README.md** - Full overview and features
2. **SETUP.md** - Detailed installation guide
3. **PROJECT_SUMMARY.md** - Complete project structure
4. **QUICK_START.txt** - Quick reference guide

---

## 🛠️ Technology

- **Nx** - Monorepo management
- **Next.js 16** - Frontend framework
- **Express.js** - Backend API
- **React 19** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Jest** - Testing

---

## 📁 Project Layout

```
tor/
├── apps/              # 5 Applications
│   ├── web/           # Main web app
│   ├── backend/       # API server
│   ├── admin/         # Admin dashboard
│   ├── super-admin/   # Super admin panel
│   └── public/        # Public pages
├── libs/              # Shared code
│   └── shared/        # Common utilities
└── docs/              # Documentation files
```

---

## 🎨 What Each App Does

### Web App (3000)
Your main customer-facing web application with modern UI styling.

### Backend API (3001)
REST API server with health check and test endpoints:
- `GET /api/health` - Check if server is running
- `GET /api/hello` - Get a hello message

### Admin (3002)
Dashboard for administrators to manage content and users.

### Super Admin (3003)
Premium system administration panel with elevated permissions.

### Public (3004)
Public-facing informational pages for visitors.

---

## 💻 Development Workflow

1. **Start everything**: `npm run start:all`
2. **Edit files** in `apps/` or `libs/` directories
3. **See changes** instantly (hot reload works!)
4. **Build for production**: `npm run build:all`

---

## 🔍 Using Shared Library

Share code across all applications using the shared library:

```typescript
import { User, ApiResponse, formatDate } from '@tor/shared';
```

Add new exports to: `libs/shared/src/index.ts`

---

## ❌ Troubleshooting

### Port already in use?
```bash
# Kill process on specific port (macOS/Linux)
lsof -ti:3000 | xargs kill -9
```

### Module not found?
```bash
# Clear cache and reinstall
rm -rf node_modules dist
npm install
```

### Nx issues?
```bash
# Reset Nx cache
nx reset
npm install
```

---

## 🎯 Next Steps

1. ✅ Run `npm install`
2. ✅ Run `npm run start:all`
3. ✅ Visit http://localhost:3000
4. ✅ Start editing files in `apps/`
5. ✅ Build when ready: `npm run build:all`

---

## 📞 Need Help?

- Check the **README.md** file
- Read **SETUP.md** for detailed guide
- View **PROJECT_SUMMARY.md** for complete structure
- Visit [Nx Docs](https://nx.dev)

---

## 🎉 Ready?

```bash
npm install && npm run start:all
```

**Happy coding! 🚀**

