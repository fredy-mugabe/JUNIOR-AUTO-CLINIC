import { Invoice } from '../AccountantDashboard';
import { Job } from '../ReceptionistDashboard';
import { FileText, Printer } from 'lucide-react';

interface InvoicesTabProps {
  invoices: Invoice[];
  jobs: Job[];
}

export function InvoicesTab({ invoices, jobs }: InvoicesTabProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric',
      month: 'short', 
      day: 'numeric'
    });
  };

  const getPaymentStatusBadge = (status: Invoice['status']) => {
    const badges = {
      UNPAID: 'bg-red-100 text-red-700',
      PARTIALLY_PAID: 'bg-orange-100 text-orange-700',
      PAID: 'bg-green-100 text-green-700'
    };

    const labels = {
      UNPAID: 'Unpaid',
      PARTIALLY_PAID: 'Partially Paid',
      PAID: 'Paid'
    };

    return (
      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${badges[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const handlePrint = (invoice: Invoice) => {
    // Mock print functionality
    console.log('Printing invoice:', invoice.id);
    alert(`Printing ${invoice.id}...`);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-gray-800">Invoices</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'} issued
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">Total Invoiced</div>
            <div className="text-xl text-gray-800">
              {invoices.reduce((sum, inv) => sum + inv.grandTotal, 0).toLocaleString()} RWF
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="text-xs text-green-700 mb-1">Total Paid</div>
            <div className="text-xl text-green-700">
              {invoices.reduce((sum, inv) => sum + inv.amountPaid, 0).toLocaleString()} RWF
            </div>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <div className="text-xs text-red-700 mb-1">Balance Due</div>
            <div className="text-xl text-red-700">
              {invoices.reduce((sum, inv) => sum + inv.balanceDue, 0).toLocaleString()} RWF
            </div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="text-xs text-blue-700 mb-1">Paid Invoices</div>
            <div className="text-xl text-blue-700">
              {invoices.filter(i => i.status === 'PAID').length} / {invoices.length}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          {invoices.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-2">No invoices yet</p>
              <p className="text-sm text-gray-400">Generate invoices from the Job Costing tab</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Invoice #
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Job ID
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Client
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Vehicle
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Invoice Date
                    </th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600">
                      Grand Total
                    </th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600">
                      Amount Paid
                    </th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600">
                      Balance Due
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Status
                    </th>
                    <th className="text-center px-6 py-3 text-xs text-gray-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoices.map((invoice) => (
                    <tr 
                      key={invoice.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-gray-800">{invoice.id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">{invoice.jobId}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-800">{invoice.clientName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">{invoice.vehiclePlate}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">{formatDate(invoice.invoiceDate)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-medium text-gray-800">
                          {invoice.grandTotal.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-green-700">
                          {invoice.amountPaid.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-sm font-medium ${
                          invoice.balanceDue > 0 ? 'text-red-700' : 'text-gray-600'
                        }`}>
                          {invoice.balanceDue.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {getPaymentStatusBadge(invoice.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handlePrint(invoice)}
                            className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Print invoice"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
