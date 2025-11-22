'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import TenantLayout from '@/components/layout/TenantLayout';
import { useAuthStore } from '@/store/auth-store';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);

  const { data: employee } = useQuery({
    queryKey: ['employee', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const response = await api.get(`/employees/${user.id}`);
      return response.data.data;
    },
    enabled: !!user?.id,
  });

  return (
    <TenantLayout>
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
        </div>

        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Personal Information</h3>
          </div>
          <div className="border-t border-gray-200 px-4 py-5 sm:px-6">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="mt-1 text-sm text-gray-900">{user?.email}</dd>
              </div>
              {employee && (
                <>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Employee Code</dt>
                    <dd className="mt-1 text-sm text-gray-900">{employee.employeeCode}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {employee.firstName} {employee.lastName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Phone</dt>
                    <dd className="mt-1 text-sm text-gray-900">{employee.phone || 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Department</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {employee.department?.name || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Position</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {employee.jobPosition?.title || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Hire Date</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {new Date(employee.hireDate).toLocaleDateString()}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        </div>
      </div>
    </TenantLayout>
  );
}

