# 🚀 Tor Monorepo

A powerful monorepo built with Nx, featuring multiple Next.js applications, an Express backend, and shared libraries.

## 📋 Project Structure

```
tor/
├── apps/
│   ├── web/              # Main web application (Next.js) - Port 3000
│   ├── backend/          # Express API server - Port 3001
│   ├── admin/            # Admin dashboard (Next.js) - Port 3002
│   ├── super-admin/      # Super admin panel (Next.js) - Port 3003
│   └── public/           # Public pages (Next.js) - Port 3004
├── libs/
│   └── shared/           # Shared utilities and types
├── nx.json               # Nx configuration
├── tsconfig.base.json    # Base TypeScript configuration
└── package.json          # Project dependencies
```

## 🎯 Applications

### Web App (Port 3000)
Main customer-facing web application built with Next.js.
```bash
npm run start:web
```

### Backend API (Port 3001)
Express.js backend server for API endpoints.
```bash
npm run start:backend
```

### Admin Dashboard (Port 3002)
Admin interface for managing content and users.
```bash
npm run start:admin
```

### Super Admin Panel (Port 3003)
System administration panel with elevated permissions.
```bash
npm run start:super-admin
```

### Public Pages (Port 3004)
Public-facing informational pages.
```bash
npm run start:public
```

## 📦 Shared Libraries

### @tor/shared
Common utilities, types, and interfaces used across applications.

**Location:** `libs/shared/src`

**Exports:**
- `User` interface
- `ApiResponse` interface
- Utility functions

## 🚀 Getting Started

### Installation
```bash
npm install
```

### Start All Applications
```bash
npm run start:all
```

### Start Individual Applications
```bash
# Web application
npm run start:web

# Backend server
npm run start:backend

# Admin dashboard
npm run start:admin

# Super admin panel
npm run start:super-admin

# Public pages
npm run start:public
```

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

### Run Tests
```bash
npm run test
```

### Run Linting
```bash
npm run lint
```

### View Dependency Graph
```bash
npm run dep-graph
```

## 🛠️ Technology Stack

- **Monorepo:** Nx
- **Frontend:** Next.js 16, React 19, Tailwind CSS
- **Backend:** Express.js
- **Language:** TypeScript
- **Testing:** Jest
- **Linting:** ESLint
- **Package Manager:** npm

## 📝 Scripts Summary

| Script | Purpose |
|--------|---------|
| `npm run start:web` | Start web application |
| `npm run start:backend` | Start backend server |
| `npm run start:admin` | Start admin dashboard |
| `npm run start:super-admin` | Start super admin panel |
| `npm run start:public` | Start public pages |
| `npm run start:all` | Start all applications in parallel |
| `npm run build:all` | Build all applications |
| `npm run test` | Run all tests |
| `npm run lint` | Run linting on all projects |
| `npm run dep-graph` | Visualize dependency graph |

## 🎨 Features

✅ **Multi-application monorepo** with Nx
✅ **Shared libraries** for code reuse
✅ **TypeScript** support across all applications
✅ **Next.js** for all frontend applications
✅ **Express** backend with API endpoints
✅ **Tailwind CSS** for styling
✅ **ESLint** for code quality
✅ **Jest** for testing

## 📚 Learn More

- [Nx Documentation](https://nx.dev)
- [Next.js Documentation](https://nextjs.org/docs)
- [Express Documentation](https://expressjs.com)
- [TypeScript Documentation](https://www.typescriptlang.org)

## 📄 License

MIT

## 👨‍💻 Development

All applications are configured to run on different ports to avoid conflicts:
- Web: 3000
- Backend: 3001
- Admin: 3002
- Super Admin: 3003
- Public: 3004

You can run `npm run start:all` to start all applications simultaneously for full-stack development.

---

**Happy coding! 🎉**
