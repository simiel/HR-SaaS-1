# HR SaaS Backend

NestJS backend API for the HR & Payroll SaaS platform.

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT (access + refresh tokens)
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI

## Project Structure

```
src/
├── auth/              # Authentication & authorization
├── tenants/           # Tenant management
├── users/             # User management
├── employees/         # Employee management
├── leave/             # Leave & time-off management
├── timesheets/        # Time & attendance
├── payroll/           # Payroll engine
├── notifications/     # Notification system
├── audit/             # Audit logging
├── platform/          # Platform admin features
├── common/            # Shared utilities, guards, decorators
└── prisma/            # Prisma service & schema
```

## Setup

1. **Install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

Copy `.env.example` to `.env` and configure:

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/hr_saas_db"
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret-key"
```

3. **Run database migrations:**

```bash
npm run prisma:migrate
```

4. **Seed the database:**

```bash
npm run prisma:seed
```

5. **Start the development server:**

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`
API Documentation (Swagger) at `http://localhost:3000/api/docs`

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for access tokens
- `JWT_EXPIRES_IN` - Access token expiration (default: 15m)
- `JWT_REFRESH_SECRET` - Secret for refresh tokens
- `JWT_REFRESH_EXPIRES_IN` - Refresh token expiration (default: 7d)
- `REDIS_HOST` - Redis host (optional)
- `REDIS_PORT` - Redis port (optional)
- `PORT` - Server port (default: 3000)
- `FRONTEND_URL` - Frontend URL for CORS

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/password-reset/request` - Request password reset
- `POST /api/v1/auth/password-reset/reset` - Reset password
- `GET /api/v1/auth/me` - Get current user

### Employees
- `GET /api/v1/employees` - List employees
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/:id` - Get employee
- `PATCH /api/v1/employees/:id` - Update employee
- `DELETE /api/v1/employees/:id` - Delete employee

### Leave
- `GET /api/v1/leave/requests` - List leave requests
- `POST /api/v1/leave/requests` - Create leave request
- `POST /api/v1/leave/requests/:id/approve` - Approve leave request

### Payroll
- `POST /api/v1/payroll/runs` - Create payroll run
- `POST /api/v1/payroll/runs/:id/finalize` - Finalize payroll run
- `GET /api/v1/payroll/payslips` - Get payslips

### Platform Admin
- `GET /api/v1/platform/dashboard` - Platform dashboard
- `POST /api/v1/platform/tenants/:id/impersonate` - Impersonate tenant

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Database Migrations

```bash
# Create a new migration
npm run prisma:migrate

# Apply migrations (production)
npm run prisma:migrate:deploy

# Open Prisma Studio
npm run prisma:studio
```

## Multi-Tenancy

The application uses **row-level multi-tenancy**:
- All tenant-scoped entities have a `tenantId` field
- Tenant context is enforced via `TenantGuard`
- All queries are automatically filtered by `tenantId`

## Roles & Permissions

### Platform Roles
- `PLATFORM_SUPER_ADMIN` - Full platform access
- `PLATFORM_SUPPORT` - Support access

### Tenant Roles
- `TENANT_ADMIN` - Full tenant access
- `HR_ADMIN` - HR management
- `PAYROLL_OFFICER` - Payroll management
- `MANAGER` - Team management & approvals
- `EMPLOYEE` - Basic employee access
- `AUDITOR` - Read-only access

## Payroll Engine

The payroll engine supports:
- Configurable tax bands (Ghana PAYE-style)
- Statutory contributions (SSNIT-style)
- Multiple earning types
- Multiple deduction types
- Automatic calculation of net pay

## Audit Logging

All sensitive operations are logged:
- Employee CRUD operations
- Leave approvals
- Payroll runs
- User management
- Platform admin actions

