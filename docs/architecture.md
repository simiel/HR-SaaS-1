# Architecture Overview

## System Architecture

The HR & Payroll SaaS platform is built as a multi-tenant application with clear separation between platform-level and tenant-level functionality.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                      │
│  ┌──────────────┐              ┌──────────────┐           │
│  │ Tenant UI     │              │ Platform UI   │           │
│  └──────────────┘              └──────────────┘           │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST API
                            │
┌─────────────────────────────────────────────────────────────┐
│                   Backend API (NestJS)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Auth Module  │  │ Tenant Module │  │ Payroll      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Leave Module │  │ Employees    │  │ Notifications│     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼──────┐  ┌───────▼──────┐  ┌───────▼──────┐
│  PostgreSQL  │  │     Redis     │  │   (Future)    │
│  (Primary DB)│  │   (Cache)    │  │  Message Queue│
└──────────────┘  └───────────────┘  └──────────────┘
```

## Multi-Tenancy Model

### Row-Level Security

The application uses a **single database, row-level separation** approach:

- Every tenant-scoped entity has a `tenantId` field
- Tenant context is determined by:
  - Subdomain (`tenantSlug.myapp.com`)
  - `X-Tenant-Id` header
  - JWT claim
- All queries are automatically filtered by `tenantId` via middleware/guards

### Data Isolation

```typescript
// Example: All tenant queries are scoped
const employees = await prisma.employee.findMany({
  where: { tenantId: request.tenantId }
});
```

## Authentication & Authorization

### JWT-Based Auth

- **Access Token**: Short-lived (15 minutes), contains user info and roles
- **Refresh Token**: Long-lived (7 days), used to refresh access tokens

### Role-Based Access Control (RBAC)

**Platform Roles:**
- `PLATFORM_SUPER_ADMIN` - Full platform control
- `PLATFORM_SUPPORT` - Support access

**Tenant Roles:**
- `TENANT_ADMIN` - Full tenant control
- `HR_ADMIN` - HR management
- `PAYROLL_OFFICER` - Payroll management
- `MANAGER` - Team management & approvals
- `EMPLOYEE` - Basic access
- `AUDITOR` - Read-only access

## Payroll Engine

### Calculation Flow

```
1. Get Employee Salary Structure
   ├── Base Salary
   ├── Earnings (Allowances, Overtime)
   └── Deductions (Loans, Union Dues)

2. Calculate Gross Earnings
   └── Sum of all earnings

3. Apply Statutory Contributions
   ├── Social Security (Employee + Employer)
   └── Other statutory deductions

4. Calculate Taxable Income
   └── Gross - Non-taxable deductions

5. Apply Tax Bands (PAYE)
   └── Progressive tax calculation

6. Calculate Net Pay
   └── Gross - Deductions - Tax
```

### Configurable Tax System

The system supports configurable tax bands:

```json
{
  "taxBands": [
    { "min": 0, "max": 365, "rate": 0 },
    { "min": 365, "max": 475, "rate": 5 },
    { "min": 475, "max": 685, "rate": 10 },
    { "min": 685, "max": null, "rate": 30 }
  ],
  "reliefs": [
    { "name": "Personal Relief", "amount": 50 }
  ]
}
```

## Approval Workflows

### Generic Approval Engine

All approvals use a unified `ApprovalRequest` model:

- **Type**: LEAVE_REQUEST, TIMESHEET, PAYROLL_RUN, etc.
- **Status**: PENDING, APPROVED, REJECTED
- **Multi-step**: Supports multi-level approvals
- **History**: Complete audit trail

### Leave Approval Flow

```
Employee → Creates Leave Request
    ↓
Manager → Receives Notification
    ↓
Manager → Approves/Rejects
    ↓
Employee → Receives Status Update
    ↓
System → Updates Leave Balance
```

## Notification System

### In-App Notifications

- Stored in `Notification` table
- Real-time updates via polling (can be upgraded to WebSockets)
- Types: APPROVAL_REQUEST, PAYSLIP_AVAILABLE, etc.

### Email Notifications

- Pluggable email service (abstracted)
- Templates for key events
- Prepared for SMS integration

## Audit Logging

Every sensitive operation creates an audit log entry:

- **Actor**: User who performed the action
- **Action**: CREATE_EMPLOYEE, APPROVE_LEAVE, etc.
- **Entity**: Type and ID of affected entity
- **Changes**: Old value → New value
- **Metadata**: IP address, user agent, timestamp

## Database Schema

### Key Entities

**Platform Level:**
- `PlatformUser` - Platform admins
- `Tenant` - Tenant records

**Tenant Level:**
- `User` - Application users
- `Employee` - Employee records
- `LeaveRequest` - Leave requests
- `PayrollRun` - Payroll runs
- `Payslip` - Individual payslips
- `AuditLog` - Audit trail

See [Database Schema](./database-schema.md) for detailed ERD.

## API Design

### RESTful Endpoints

- `/api/v1/auth/*` - Authentication
- `/api/v1/employees/*` - Employee management
- `/api/v1/leave/*` - Leave management
- `/api/v1/payroll/*` - Payroll operations
- `/api/v1/platform/*` - Platform admin

### Versioning

All APIs are versioned (`/api/v1/`) to support future changes.

### Documentation

Swagger/OpenAPI documentation available at `/api/docs`

## Security

### Data Isolation
- Strict tenant scoping at database level
- Guards prevent cross-tenant access

### Authentication
- JWT tokens with secure storage
- Password hashing with argon2
- Refresh token rotation

### Authorization
- Role-based access control
- Fine-grained permissions
- Server-side validation (never trust client)

## Scalability Considerations

### Current Architecture
- Single database with row-level separation
- Suitable for small to medium scale

### Future Enhancements
- Database sharding per tenant (if needed)
- Message queue for async processing
- Caching layer (Redis) for frequently accessed data
- CDN for static assets
- Load balancing for API servers

## Deployment

### Docker-Based
- Containerized backend and frontend
- Docker Compose for local development
- Ready for container orchestration (Kubernetes)

### CI/CD
- GitHub Actions for automated testing
- Automated deployments (can be configured)

