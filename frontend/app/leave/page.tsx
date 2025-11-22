'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import TenantLayout from '@/components/layout/TenantLayout';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';

export default function LeavePage() {
  const user = useAuthStore((state) => state.user);
  const hasRole = useAuthStore((state) => state.hasRole);

  const { data: leaveRequests, isLoading } = useQuery({
    queryKey: ['leave-requests'],
    queryFn: async () => {
      const response = await api.get('/leave/requests');
      return response.data.data;
    },
  });

  return (
    <TenantLayout>
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
          <Link
            href="/leave/new"
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Request Leave
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <div className="px-4 py-5 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Leave Requests</h3>
            </div>
            <ul className="divide-y divide-gray-200">
              {leaveRequests && leaveRequests.length > 0 ? (
                leaveRequests.map((request: any) => (
                  <li key={request.id} className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {request.employee?.firstName} {request.employee?.lastName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {request.leaveType?.name} - {request.days} days
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(request.startDate).toLocaleDateString()} -{' '}
                          {new Date(request.endDate).toLocaleDateString()}
                        </div>
                        {request.reason && (
                          <div className="text-sm text-gray-500 mt-1">{request.reason}</div>
                        )}
                      </div>
                      <div className="flex items-center space-x-4">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            request.status === 'APPROVED'
                              ? 'bg-green-100 text-green-800'
                              : request.status === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {request.status}
                        </span>
                        {request.status === 'PENDING' &&
                          (hasRole('MANAGER') || hasRole('TENANT_ADMIN') || hasRole('HR_ADMIN')) && (
                            <Link
                              href={`/leave/${request.id}/approve`}
                              className="text-primary-600 hover:text-primary-900 text-sm font-medium"
                            >
                              Review
                            </Link>
                          )}
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="px-4 py-8 text-center text-gray-500">No leave requests found</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </TenantLayout>
  );
}

