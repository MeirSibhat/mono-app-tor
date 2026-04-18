# 🚀 Tor Monorepo - Setup Guide

This guide will help you get started with the Tor Monorepo application.

## ✅ Pre-Installation Setup

The monorepo has been created with the following structure:

```
tor/
├── apps/
│   ├── web/              ✅ Next.js web app (Port 3000)
│   ├── backend/          ✅ Express API (Port 3001)
│   ├── admin/            ✅ Next.js admin panel (Port 3002)
│   ├── super-admin/      ✅ Next.js super admin (Port 3003)
│   └── public/           ✅ Next.js public pages (Port 3004)
├── libs/
│   └── shared/           ✅ Shared library
├── nx.json               ✅ Nx configuration
├── tsconfig.base.json    ✅ TypeScript config
├── package.json          ✅ All dependencies configured
└── .eslintrc.json        ✅ ESLint configuration
```

## 🛠️ Installation Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Verify Installation
```bash
npm ls nx
```

## 🚀 Running Applications

### Start All Applications (Recommended for Development)
```bash
npm run start:all
```

This will start all 5 applications in parallel:
- **Web App**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Admin Dashboard**: http://localhost:3002
- **Super Admin Panel**: http://localhost:3003
- **Public Pages**: http://localhost:3004

### Start Individual Applications

**Web Application:**
```bash
npm run start:web
# Visit http://localhost:3000
```

**Backend API:**
```bash
npm run start:backend
# Try http://localhost:3001/api/health
```

**Admin Dashboard:**
```bash
npm run start:admin
# Visit http://localhost:3002
```

**Super Admin Panel:**
```bash
npm run start:super-admin
# Visit http://localhost:3003
```

**Public Pages:**
```bash
npm run start:public
# Visit http://localhost:3004
```

## 🏗️ Building Applications

### Build All Applications
```bash
npm run build:all
```

### Build Individual Applications
```bash
npm run build:web
npm run build:backend
npm run build:admin
npm run build:super-admin
npm run build:public
```

## 📊 Other Useful Commands

### View Dependency Graph
```bash
npm run dep-graph
```

### Run Linting
```bash
npm run lint
```

### Run Tests
```bash
npm run test
```

## 🎯 Application Details

### Web App (Port 3000)
- **Framework**: Next.js
- **Purpose**: Main customer-facing application
- **Location**: `apps/web/src/pages/index.tsx`

### Backend API (Port 3001)
- **Framework**: Express.js
- **Purpose**: REST API server
- **Location**: `apps/backend/src/main.ts`
- **Health Check**: GET http://localhost:3001/api/health

### Admin Dashboard (Port 3002)
- **Framework**: Next.js
- **Purpose**: Admin content management
- **Location**: `apps/admin/src/pages/index.tsx`

### Super Admin Panel (Port 3003)
- **Framework**: Next.js
- **Purpose**: System administration
- **Location**: `apps/super-admin/src/pages/index.tsx`

### Public Pages (Port 3004)
- **Framework**: Next.js
- **Purpose**: Public-facing informational pages
- **Location**: `apps/public/src/pages/index.tsx`

## 📚 Shared Library

The shared library is located at `libs/shared/src/` and exports:

- `User` interface
- `ApiResponse` interface
- `APP_NAME` constant
- `APP_VERSION` constant
- `formatDate()` utility function

To use in any application:
```typescript
import { User, ApiResponse, formatDate } from '@tor/shared';
```

## 🔧 Development Tips

1. **Keep servers running**: Use `npm run start:all` to keep all applications running while developing
2. **Hot reload**: All applications support hot reload on file changes
3. **API testing**: Use tools like Postman or Thunder Client to test the backend API
4. **Port conflicts**: If any port is already in use, stop the application and try again

## ❓ Troubleshooting

### Port already in use
```bash
# Kill process on specific port (macOS/Linux)
lsof -ti:3000 | xargs kill -9
```

### Clear cache and reinstall
```bash
rm -rf node_modules dist
npm install
```

### Module not found errors
```bash
# Clear Nx cache
nx reset
npm install
```

## 📖 Learn More

- [Nx Documentation](https://nx.dev)
- [Next.js Documentation](https://nextjs.org/docs)
- [Express Documentation](https://expressjs.com)

## 🎉 You're All Set!

Your Tor Monorepo is ready to use. Start developing with:
```bash
npm run start:all
```

Happy coding! 🚀
