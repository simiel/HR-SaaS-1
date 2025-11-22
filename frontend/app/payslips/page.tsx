'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import TenantLayout from '@/components/layout/TenantLayout';
import { useAuthStore } from '@/store/auth-store';

export default function PayslipsPage() {
  const user = useAuthStore((state) => state.user);

  const { data: payslips, isLoading } = useQuery({
    queryKey: ['payslips'],
    queryFn: async () => {
      const response = await api.get('/payroll/payslips');
      return response.data.data;
    },
  });

  return (
    <TenantLayout>
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Payslips</h1>
        </div>

        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {payslips && payslips.length > 0 ? (
                payslips.map((payslip: any) => (
                  <li key={payslip.id} className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {new Date(payslip.periodStart).toLocaleDateString()} -{' '}
                          {new Date(payslip.periodEnd).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-500">
                          Pay Date: {new Date(payslip.payDate).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center space-x-6">
                        <div className="text-right">
                          <div className="text-sm text-gray-500">Net Pay</div>
                          <div className="text-lg font-semibold text-gray-900">
                            GHS {payslip.netPay.toFixed(2)}
                          </div>
                        </div>
                        <a
                          href={`/payslips/${payslip.id}`}
                          className="text-primary-600 hover:text-primary-900 text-sm font-medium"
                        >
                          View Details
                        </a>
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="px-4 py-8 text-center text-gray-500">No payslips found</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </TenantLayout>
  );
}

