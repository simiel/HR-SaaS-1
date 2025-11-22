# API Documentation

## Base URL

```
http://localhost:3000/api/v1
```

## Authentication

Most endpoints require authentication via JWT Bearer token.

```http
Authorization: Bearer <access_token>
```

## Common Response Format

### Success Response

```json
{
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response

```json
{
  "errorCode": "ERROR_CODE",
  "message": "Error message",
  "details": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/v1/endpoint"
}
```

## Endpoints

### Authentication

#### Login

```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "tenantSlug": "tenant-slug" // Optional for tenant users
}
```

**Response:**

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "tenantId": "uuid",
      "roles": ["EMPLOYEE"]
    }
  }
}
```

#### Refresh Token

```http
POST /auth/refresh
Authorization: Bearer <refresh_token>
```

#### Get Current User

```http
GET /auth/me
Authorization: Bearer <access_token>
```

### Employees

#### List Employees

```http
GET /employees?departmentId=uuid&status=ACTIVE
Authorization: Bearer <access_token>
```

#### Create Employee

```http
POST /employees
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "hireDate": "2024-01-01",
  "jobPositionId": "uuid",
  "departmentId": "uuid"
}
```

#### Get Employee

```http
GET /employees/:id
Authorization: Bearer <access_token>
```

#### Update Employee

```http
PATCH /employees/:id
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "firstName": "Jane",
  "status": "ACTIVE"
}
```

### Leave

#### Create Leave Request

```http
POST /leave/requests
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "employeeId": "uuid",
  "leaveTypeId": "uuid",
  "startDate": "2024-02-01",
  "endDate": "2024-02-05",
  "reason": "Vacation"
}
```

#### List Leave Requests

```http
GET /leave/requests?employeeId=uuid
Authorization: Bearer <access_token>
```

#### Approve Leave Request

```http
POST /leave/requests/:id/approve
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "comment": "Approved"
}
```

### Payroll

#### Create Payroll Run

```http
POST /payroll/runs
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "periodStart": "2024-01-01",
  "periodEnd": "2024-01-31",
  "payDate": "2024-02-05"
}
```

#### Finalize Payroll Run

```http
POST /payroll/runs/:id/finalize
Authorization: Bearer <access_token>
```

#### Get Payslips

```http
GET /payroll/payslips?employeeId=uuid
Authorization: Bearer <access_token>
```

### Notifications

#### Get Notifications

```http
GET /notifications?isRead=false
Authorization: Bearer <access_token>
```

#### Mark as Read

```http
PATCH /notifications/:id/read
Authorization: Bearer <access_token>
```

### Platform Admin

#### Get Dashboard

```http
GET /platform/dashboard
Authorization: Bearer <access_token>
```

#### Impersonate Tenant

```http
POST /platform/tenants/:id/impersonate
Authorization: Bearer <access_token>
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

- 100 requests per minute per IP
- Rate limit headers included in responses

## Swagger Documentation

Interactive API documentation available at:

```
http://localhost:3000/api/docs
```

