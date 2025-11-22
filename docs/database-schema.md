# Database Schema

## Entity Relationship Diagram

```
┌─────────────────┐
│  PlatformUser   │
│  (Platform)     │
└─────────────────┘
         │
         │
┌─────────────────┐
│     Tenant      │◄────┐
│  (Platform)     │     │
└─────────────────┘     │
         │              │
         │              │
    ┌────┴────┐         │
    │         │         │
┌───▼───┐ ┌──▼────┐     │
│ User  │ │Employee│    │
└───┬───┘ └───┬───┘     │
    │         │         │
    │    ┌────┴────┐   │
    │    │ Leave   │   │
    │    │ Request │   │
    │    └─────────┘   │
    │                  │
┌───▼──────────┐       │
│ PayrollRun   │───────┘
└───┬──────────┘
    │
┌───▼──────┐
│ Payslip  │
└──────────┘
```

## Key Entities

### Platform Level

**PlatformUser**
- Platform administrators and support staff
- No tenant association

**Tenant**
- Represents a company/organization
- Contains tenant metadata (name, slug, timezone, etc.)

### Tenant Level

**User**
- Application users (employees, admins, managers)
- Links to Employee record (if applicable)
- Has roles via UserRole

**Employee**
- Employee records
- Contains personal and employment information
- Links to Department, JobPosition, Manager

**LeaveRequest**
- Leave/time-off requests
- Has approval workflow
- Updates LeaveBalance

**PayrollRun**
- Represents a payroll processing period
- Contains multiple Payslips
- Has approval workflow

**Payslip**
- Individual employee payslip
- Contains earnings, deductions, tax, net pay
- Links to PayrollRun

**ApprovalRequest**
- Generic approval workflow
- Used for LeaveRequest, Timesheet, PayrollRun, etc.
- Has ApprovalHistory for audit trail

**AuditLog**
- Audit trail for all sensitive operations
- Tracks who did what, when, and what changed

## Multi-Tenancy

All tenant-scoped entities have:
- `tenantId` field (UUID, indexed)
- Foreign key constraint to `Tenant.id`
- Cascade delete on tenant deletion

## Indexes

Key indexes for performance:
- `tenantId` on all tenant-scoped entities
- `tenantId + email` on User (unique)
- `tenantId + employeeCode` on Employee (unique)
- `employeeId + leaveTypeId + year` on LeaveBalance (unique)
- `payrollRunId + employeeId` on Payslip (unique)

## Relationships

### User ↔ Employee
- One-to-one (optional)
- User.id can equal Employee.id

### Employee → Manager
- Self-referential (Employee.managerId → Employee.id)

### LeaveRequest → ApprovalRequest
- One-to-one (via targetEntityId)

### PayrollRun → Payslip
- One-to-many

### Payslip → PayrollItem
- One-to-many

## Data Types

- **UUIDs**: Used for all primary keys
- **Decimal**: Used for monetary values (salary, amounts)
- **JSON**: Used for flexible data (address, emergency contacts, config)
- **DateTime**: UTC timestamps for all dates

## Constraints

- Unique constraints on tenant-scoped fields:
  - `tenantId + email` (User)
  - `tenantId + employeeCode` (Employee)
  - `tenantId + slug` (Tenant)
- Foreign key constraints with cascade delete
- Check constraints on enums (status fields)

