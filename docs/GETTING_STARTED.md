# Getting Started Guide

## Quick Start

### Prerequisites

- Node.js 18+ (LTS)
- Docker & Docker Compose
- PostgreSQL 14+ (or use Docker)
- Redis (or use Docker)

### Step 1: Start Infrastructure

```bash
docker-compose up -d postgres redis
```

This starts PostgreSQL and Redis containers.

### Step 2: Set Up Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your configuration

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Start backend
npm run start:dev
```

Backend will be available at `http://localhost:3000`
API Docs at `http://localhost:3000/api/docs`

### Step 3: Set Up Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1" > .env.local

# Start frontend
npm run dev
```

Frontend will be available at `http://localhost:3001`

## Demo Credentials

After seeding, you can login with:

### Platform Super Admin
- Email: `platform@admin.com`
- Password: `Admin123!`

### Tenant: Akwaaba Foods Ltd
- Admin Email: `hr@akwaaba.com`
- Password: `Admin123!`
- Tenant Slug: `akwaaba-foods`

### Tenant: Accra Tech Hub
- Admin Email: `hr@accratech.com`
- Password: `Admin123!`
- Tenant Slug: `accra-tech`

## Testing the Application

### 1. Login as Tenant Admin

1. Go to `http://localhost:3001/login`
2. Enter tenant slug: `akwaaba-foods`
3. Enter email: `hr@akwaaba.com`
4. Enter password: `Admin123!`

### 2. Create an Employee

```bash
curl -X POST http://localhost:3000/api/v1/employees \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "hireDate": "2024-01-01",
    "jobPositionId": "<position-id>",
    "departmentId": "<department-id>"
  }'
```

### 3. Create a Leave Request

```bash
curl -X POST http://localhost:3000/api/v1/leave/requests \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "<employee-id>",
    "leaveTypeId": "<leave-type-id>",
    "startDate": "2024-02-01",
    "endDate": "2024-02-05",
    "reason": "Vacation"
  }'
```

### 4. Run Payroll

```bash
curl -X POST http://localhost:3000/api/v1/payroll/runs \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "periodStart": "2024-01-01",
    "periodEnd": "2024-01-31",
    "payDate": "2024-02-05"
  }'
```

## Development Workflow

### Backend Development

1. Make changes to NestJS modules
2. Run `npm run start:dev` for hot reload
3. Run `npm run test` to run tests
4. Check Swagger docs at `/api/docs`

### Frontend Development

1. Make changes to Next.js pages/components
2. Run `npm run dev` for hot reload
3. Run `npm run lint` to check code quality

### Database Changes

1. Modify `prisma/schema.prisma`
2. Run `npm run prisma:migrate` to create migration
3. Run `npm run prisma:generate` to regenerate Prisma Client

## Production Deployment

### Backend

1. Build Docker image:
```bash
cd backend
docker build -t hr-saas-backend .
```

2. Run container:
```bash
docker run -p 3000:3000 \
  -e DATABASE_URL="..." \
  -e JWT_SECRET="..." \
  hr-saas-backend
```

### Frontend

1. Build Docker image:
```bash
cd frontend
docker build -t hr-saas-frontend .
```

2. Run container:
```bash
docker run -p 3001:3001 \
  -e NEXT_PUBLIC_API_URL="..." \
  hr-saas-frontend
```

## Troubleshooting

### Database Connection Issues

- Ensure PostgreSQL is running: `docker ps`
- Check DATABASE_URL in `.env`
- Verify database exists

### Port Already in Use

- Backend: Change PORT in `.env` (default: 3000)
- Frontend: Change port in `package.json` script (default: 3001)

### Migration Issues

- Reset database: `npx prisma migrate reset`
- Check Prisma schema for errors
- Ensure database is accessible

## Next Steps

1. Configure email service for notifications
2. Set up Redis for caching
3. Add more tests
4. Configure production environment variables
5. Set up monitoring and logging
6. Configure CI/CD for deployments

## Support

For issues or questions:
- Check the [Architecture Documentation](./architecture.md)
- Review [API Documentation](./api.md)
- Check backend and frontend README files

