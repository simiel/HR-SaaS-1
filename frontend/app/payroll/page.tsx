'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import TenantLayout from '@/components/layout/TenantLayout';
import Link from 'next/link';

export default function PayrollPage() {
  const { data: payrollRuns, isLoading } = useQuery({
    queryKey: ['payroll-runs'],
    queryFn: async () => {
      // This endpoint would need to be added to backend
      const response = await api.get('/payroll/runs');
      return response.data.data || [];
    },
  });

  return (
    <TenantLayout>
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Payroll</h1>
          <Link
            href="/payroll/runs/new"
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Run Payroll
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <div className="px-4 py-5 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Payroll Runs</h3>
            </div>
            <ul className="divide-y divide-gray-200">
              {payrollRuns && payrollRuns.length > 0 ? (
                payrollRuns.map((run: any) => (
                  <li key={run.id} className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {new Date(run.periodStart).toLocaleDateString()} -{' '}
                          {new Date(run.periodEnd).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-500">
                          Pay Date: {new Date(run.payDate).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            run.status === 'COMPLETED'
                              ? 'bg-green-100 text-green-800'
                              : run.status === 'DRAFT'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {run.status}
                        </span>
                        <div className="text-right">
                          <div className="text-sm text-gray-500">Total Net Pay</div>
                          <div className="text-lg font-semibold text-gray-900">
                            GHS {run.totalNet?.toFixed(2) || '0.00'}
                          </div>
                        </div>
                        {run.status === 'DRAFT' && (
                          <Link
                            href={`/payroll/runs/${run.id}`}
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
                <li className="px-4 py-8 text-center text-gray-500">No payroll runs found</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </TenantLayout>
  );
}

