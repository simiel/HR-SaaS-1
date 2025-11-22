# HR & Payroll SaaS Platform

A production-grade, multi-tenant HR & Payroll SaaS application designed for companies in Ghana with global expansion capabilities.

## 🏗️ Architecture Overview

This is a monorepo containing:
- **Backend**: NestJS API with PostgreSQL, Prisma ORM, Redis
- **Frontend**: Next.js application with tenant and platform admin UIs
- **Infrastructure**: Docker setup for local development

### Multi-Tenancy Model

The application uses a **single database, row-level separation** approach:
- Every tenant-scoped entity has a `tenantId` field
- Tenant context is determined by subdomain (`tenantSlug.myapp.com`) or `X-Tenant-Id` header
- Strict data isolation enforced via middleware/guards

### Tech Stack

**Backend**
- TypeScript + Node.js (LTS)
- NestJS framework
- PostgreSQL database
- Prisma ORM
- Redis (caching + background jobs)
- JWT authentication (access + refresh tokens)
- OpenAPI/Swagger documentation

**Frontend**
- Next.js 14+ (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui components
- React Query (TanStack Query)
- React Hook Form + Zod validation

**DevOps**
- Docker + docker-compose
- GitHub Actions CI/CD
- ESLint + Prettier

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ (LTS)
- Docker & Docker Compose
- PostgreSQL 14+ (or use Docker)
- Redis (or use Docker)

### Local Development Setup

1. **Clone and install dependencies:**

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

2. **Set up environment variables:**

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration

# Frontend
cp frontend/.env.example frontend/.env.local
# Edit frontend/.env.local with your configuration
```

3. **Start infrastructure services:**

```bash
docker-compose up -d postgres redis
```

4. **Run database migrations:**

```bash
cd backend
npm run prisma:migrate
npm run prisma:seed
```

5. **Start backend:**

```bash
cd backend
npm run start:dev
```

Backend API will be available at `http://localhost:3000`
API Documentation (Swagger) at `http://localhost:3000/api/docs`

6. **Start frontend:**

```bash
cd frontend
npm run dev
```

Frontend will be available at `http://localhost:3001`

## 📁 Project Structure

```
HR-SaaS/
├── backend/                 # NestJS backend application
│   ├── src/
│   │   ├── auth/           # Authentication & authorization
│   │   ├── tenants/        # Tenant management
│   │   ├── employees/      # Employee management
│   │   ├── leave/          # Leave & time-off management
│   │   ├── timesheets/     # Time & attendance
│   │   ├── payroll/        # Payroll engine & payslips
│   │   ├── notifications/  # Notification system
│   │   ├── audit/          # Audit logging
│   │   ├── platform/       # Platform admin features
│   │   └── common/         # Shared utilities, guards, decorators
│   ├── prisma/             # Prisma schema & migrations
│   └── test/               # Backend tests
├── frontend/               # Next.js frontend application
│   ├── app/                # Next.js App Router pages
│   │   ├── (tenant)/       # Tenant application routes
│   │   └── (platform)/     # Platform admin routes
│   ├── components/         # React components
│   ├── lib/                # Utilities, API clients
│   └── hooks/              # Custom React hooks
├── infrastructure/         # Docker, deployment configs
└── docs/                   # Documentation (architecture, ERD, etc.)
```

## 🔐 Default Demo Credentials

After seeding, you can use:

**Platform Super Admin:**
- Email: `platform@admin.com`
- Password: `Admin123!`

**Tenant: Akwaaba Foods Ltd**
- Admin Email: `hr@akwaaba.com`
- Password: `Admin123!`

**Tenant: Accra Tech Hub**
- Admin Email: `hr@accratech.com`
- Password: `Admin123!`

## 🧪 Testing

```bash
# Backend tests
cd backend
npm run test
npm run test:e2e

# Frontend tests
cd frontend
npm run test
npm run test:e2e
```

## 📚 Documentation

- [Backend README](./backend/README.md) - Backend architecture and API details
- [Frontend README](./frontend/README.md) - Frontend setup and structure
- [Architecture Documentation](./docs/architecture.md) - System architecture overview
- [Database Schema](./docs/database-schema.md) - ERD and data model
- [API Documentation](./docs/api.md) - API endpoints and examples

## 🔒 Security

- Multi-tenant data isolation enforced at database query level
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Comprehensive audit logging
- Input validation on all endpoints
- Password hashing with argon2

## 🌍 Localization

- Default timezone: Africa/Accra (Ghana)
- Currency: GHS (Ghanaian Cedi)
- Configurable per tenant
- UTC timestamps stored in database

## 📝 License

Proprietary - All rights reserved

