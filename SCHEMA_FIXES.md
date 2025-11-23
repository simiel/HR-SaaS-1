# Prisma Schema Fixes

## Issues Fixed

### 1. User-Employee Relation
**Problem**: Both sides of the relation were defining `fields` and `references`
**Fix**: Removed the relation definition from User side. Employee now properly references User via `user User? @relation(fields: [id], references: [id])`

### 2. ApprovalRequest Relations
**Problem**: ApprovalRequest was trying to create direct relations to LeaveRequest, Timesheet, and PayrollRun using `fields: [id]` which caused conflicts
**Fix**: Removed direct relations. ApprovalRequest now uses `targetEntityType` and `targetEntityId` for polymorphic relationships. Relations are queried dynamically.

### 3. Missing Tenant Relations
**Problem**: Role and ApprovalRequest models had relations to Tenant but Tenant didn't have opposite relations
**Fix**: Added `roles Role[]` and `approvalRequests ApprovalRequest[]` to Tenant model

### 4. AuditLog Dual Foreign Key
**Problem**: AuditLog had two foreign keys (`actorUser` and `platformActor`) both pointing to the same field `actorUserId`
**Fix**: Created separate fields:
- `actorUserId` for User references
- `platformActorId` for PlatformUser references

### 5. Updated Audit Service
Updated `AuditService.log()` to accept `platformActorId` parameter and use it when logging platform user actions.

## Schema Status
✅ Schema is now valid and can generate Prisma Client
✅ All relations are properly defined
✅ No conflicting foreign keys

## Next Steps
1. Run migrations: `npm run prisma:migrate`
2. Seed database: `npm run prisma:seed`
3. Start backend: `npm run start:dev`

