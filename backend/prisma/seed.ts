import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create platform super admin
  const platformAdminPassword = await argon2.hash('Admin123!');
  const platformAdmin = await prisma.platformUser.upsert({
    where: { email: 'platform@admin.com' },
    update: {},
    create: {
      email: 'platform@admin.com',
      password: platformAdminPassword,
      firstName: 'Platform',
      lastName: 'Admin',
      role: 'PLATFORM_SUPER_ADMIN',
    },
  });
  console.log('✅ Created platform super admin');

  // Create Tenant 1: Akwaaba Foods Ltd
  const tenant1Password = await argon2.hash('Admin123!');
  const tenant1 = await prisma.tenant.upsert({
    where: { slug: 'akwaaba-foods' },
    update: {},
    create: {
      name: 'Akwaaba Foods Ltd',
      slug: 'akwaaba-foods',
      industry: 'Food & Beverage',
      country: 'GH',
      timezone: 'Africa/Accra',
      status: 'ACTIVE',
      billingPlan: 'premium',
      maxUsers: 100,
    },
  });
  console.log('✅ Created tenant: Akwaaba Foods Ltd');

  // Create default roles for tenant1
  const tenant1Roles = await Promise.all([
    prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant1.id, code: 'TENANT_ADMIN' } },
      update: {},
      create: {
        tenantId: tenant1.id,
        name: 'Tenant Admin',
        code: 'TENANT_ADMIN',
        permissions: ['*'],
      },
    }),
    prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant1.id, code: 'HR_ADMIN' } },
      update: {},
      create: {
        tenantId: tenant1.id,
        name: 'HR Admin',
        code: 'HR_ADMIN',
        permissions: ['employees.*', 'leave.*', 'users.*'],
      },
    }),
    prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant1.id, code: 'PAYROLL_OFFICER' } },
      update: {},
      create: {
        tenantId: tenant1.id,
        name: 'Payroll Officer',
        code: 'PAYROLL_OFFICER',
        permissions: ['payroll.*', 'employees.read'],
      },
    }),
    prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant1.id, code: 'MANAGER' } },
      update: {},
      create: {
        tenantId: tenant1.id,
        name: 'Manager',
        code: 'MANAGER',
        permissions: ['employees.read', 'leave.approve', 'timesheets.approve'],
      },
    }),
    prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant1.id, code: 'EMPLOYEE' } },
      update: {},
      create: {
        tenantId: tenant1.id,
        name: 'Employee',
        code: 'EMPLOYEE',
        permissions: ['profile.read', 'leave.request', 'timesheets.create', 'payslips.read'],
      },
    }),
  ]);

  const tenant1AdminRole = tenant1Roles[0];
  const tenant1ManagerRole = tenant1Roles[3];
  const tenant1EmployeeRole = tenant1Roles[4];

  // Create admin user for tenant1
  const tenant1Admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'hr@akwaaba.com' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'hr@akwaaba.com',
      password: tenant1Password,
      firstName: 'HR',
      lastName: 'Admin',
      userRoles: {
        create: {
          roleId: tenant1AdminRole.id,
        },
      },
    },
  });
  console.log('✅ Created admin user for Akwaaba Foods');

  // Create departments
  const dept1 = await prisma.department.create({
    data: {
      tenantId: tenant1.id,
      name: 'Operations',
      code: 'OPS',
    },
  });

  const dept2 = await prisma.department.create({
    data: {
      tenantId: tenant1.id,
      name: 'Sales',
      code: 'SALES',
    },
  });

  // Create job positions
  const position1 = await prisma.jobPosition.create({
    data: {
      tenantId: tenant1.id,
      title: 'Operations Manager',
      code: 'OPS-MGR',
      departmentId: dept1.id,
      level: 5,
    },
  });

  const position2 = await prisma.jobPosition.create({
    data: {
      tenantId: tenant1.id,
      title: 'Sales Representative',
      code: 'SALES-REP',
      departmentId: dept2.id,
      level: 3,
    },
  });

  // Create employees
  const employee1 = await prisma.employee.create({
    data: {
      tenantId: tenant1.id,
      employeeCode: 'EMP00001',
      firstName: 'Kwame',
      lastName: 'Asante',
      email: 'kwame@akwaaba.com',
      phone: '+233241234567',
      hireDate: new Date('2023-01-15'),
      employmentType: 'FULL_TIME',
      jobPositionId: position1.id,
      departmentId: dept1.id,
      status: 'ACTIVE',
    },
  });

  const employee2 = await prisma.employee.create({
    data: {
      tenantId: tenant1.id,
      employeeCode: 'EMP00002',
      firstName: 'Ama',
      lastName: 'Mensah',
      email: 'ama@akwaaba.com',
      phone: '+233241234568',
      hireDate: new Date('2023-02-01'),
      employmentType: 'FULL_TIME',
      jobPositionId: position2.id,
      departmentId: dept2.id,
      managerId: employee1.id,
      status: 'ACTIVE',
    },
  });

  // Create user for employee2
  await prisma.user.create({
    data: {
      id: employee2.id,
      tenantId: tenant1.id,
      email: employee2.email,
      password: tenant1Password,
      firstName: employee2.firstName,
      lastName: employee2.lastName,
      userRoles: {
        create: {
          roleId: tenant1EmployeeRole.id,
        },
      },
    },
  });

  // Create leave types
  const annualLeave = await prisma.leaveType.create({
    data: {
      tenantId: tenant1.id,
      name: 'Annual Leave',
      code: 'ANNUAL',
      maxDays: 21,
      isPaid: true,
    },
  });

  const sickLeave = await prisma.leaveType.create({
    data: {
      tenantId: tenant1.id,
      name: 'Sick Leave',
      code: 'SICK',
      maxDays: 10,
      isPaid: true,
    },
  });

  // Create leave balances
  await prisma.leaveBalance.create({
    data: {
      employeeId: employee2.id,
      leaveTypeId: annualLeave.id,
      balance: 21,
      accrued: 21,
      used: 0,
      year: 2024,
    },
  });

  // Create payroll config
  await prisma.payrollConfig.create({
    data: {
      tenantId: tenant1.id,
      payFrequency: 'MONTHLY',
      standardPayDay: 25,
      currency: 'GHS',
    },
  });

  // Create statutory configs (Ghana-style)
  await prisma.statutoryConfig.create({
    data: {
      tenantId: tenant1.id,
      name: 'SSNIT',
      code: 'SSNIT',
      type: 'SOCIAL_SECURITY',
      config: {
        employeeRate: 5.5,
        employerRate: 13.0,
        cap: 5000, // GHS cap
      },
    },
  });

  await prisma.statutoryConfig.create({
    data: {
      tenantId: tenant1.id,
      name: 'PAYE',
      code: 'PAYE',
      type: 'TAX',
      config: {
        taxBands: [
          { min: 0, max: 365, rate: 0 },
          { min: 365, max: 475, rate: 5 },
          { min: 475, max: 685, rate: 10 },
          { min: 685, max: 895, rate: 17.5 },
          { min: 895, max: 1205, rate: 25 },
          { min: 1205, max: null, rate: 30 },
        ],
        reliefs: [{ name: 'Personal Relief', amount: 50 }],
      },
    },
  });

  // Create earning types
  const basicSalary = await prisma.earningType.create({
    data: {
      tenantId: tenant1.id,
      name: 'Basic Salary',
      code: 'BASIC',
      isTaxable: true,
    },
  });

  const housingAllowance = await prisma.earningType.create({
    data: {
      tenantId: tenant1.id,
      name: 'Housing Allowance',
      code: 'HOUSING',
      isTaxable: true,
    },
  });

  // Create salary structure for employee2
  await prisma.employeeSalaryStructure.create({
    data: {
      employeeId: employee2.id,
      baseSalary: 3000,
      payFrequency: 'MONTHLY',
      items: {
        create: [
          {
            type: 'EARNING',
            earningTypeId: basicSalary.id,
            amount: 2500,
          },
          {
            type: 'EARNING',
            earningTypeId: housingAllowance.id,
            amount: 500,
          },
        ],
      },
    },
  });

  // Create Tenant 2: Accra Tech Hub
  const tenant2 = await prisma.tenant.upsert({
    where: { slug: 'accra-tech' },
    update: {},
    create: {
      name: 'Accra Tech Hub',
      slug: 'accra-tech',
      industry: 'Technology',
      country: 'GH',
      timezone: 'Africa/Accra',
      status: 'ACTIVE',
      billingPlan: 'standard',
      maxUsers: 50,
    },
  });
  console.log('✅ Created tenant: Accra Tech Hub');

  // Create roles for tenant2
  const tenant2AdminRole = await prisma.role.create({
    data: {
      tenantId: tenant2.id,
      name: 'Tenant Admin',
      code: 'TENANT_ADMIN',
      permissions: ['*'],
    },
  });

  // Create admin user for tenant2
  await prisma.user.create({
    data: {
      tenantId: tenant2.id,
      email: 'hr@accratech.com',
      password: tenant1Password,
      firstName: 'HR',
      lastName: 'Admin',
      userRoles: {
        create: {
          roleId: tenant2AdminRole.id,
        },
      },
    },
  });
  console.log('✅ Created admin user for Accra Tech Hub');

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

