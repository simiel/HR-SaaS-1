# HR SaaS Frontend

Next.js frontend application for the HR & Payroll SaaS platform.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Query (TanStack Query) + Zustand
- **Forms**: React Hook Form + Zod
- **HTTP Client**: Axios

## Setup

1. **Install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

Create `.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

3. **Run development server:**

```bash
npm run dev
```

The application will be available at `http://localhost:3001`

## Project Structure

```
app/
├── (tenant)/          # Tenant application routes
│   ├── dashboard/     # Employee/Manager/HR dashboards
│   ├── employees/     # Employee management
│   ├── leave/         # Leave management
│   ├── payroll/       # Payroll & payslips
│   └── profile/       # User profile
├── (platform)/        # Platform admin routes
│   ├── dashboard/     # Platform dashboard
│   └── tenants/       # Tenant management
├── login/             # Login page
└── layout.tsx          # Root layout

components/            # Reusable React components
lib/                   # Utilities, API clients, stores
hooks/                 # Custom React hooks
```

## Features

### Tenant Application
- Employee dashboard
- Leave requests & approvals
- Payslip viewing
- Timesheet submission
- Profile management

### Platform Admin
- Tenant management
- Platform dashboard
- Support tickets
- System configuration

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e
```

