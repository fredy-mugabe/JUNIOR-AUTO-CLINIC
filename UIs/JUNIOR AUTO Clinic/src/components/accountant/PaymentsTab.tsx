import { useState } from 'react';
import { Invoice } from '../AccountantDashboard';
import { DollarSign, AlertCircle, CheckCircle } from 'lucide-react';

interface PaymentsTabProps {
  invoices: Invoice[];
  onUpdatePayment: (invoiceId: string, amount: number) => void;
}

export function PaymentsTab({ invoices, onUpdatePayment }: PaymentsTabProps) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const selectedInvoice = selectedInvoiceId ? invoices.find(i => i.id === selectedInvoiceId) : null;

  const handleInvoiceSelect = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    const invoice = invoices.find(i => i.id === invoiceId);
    if (invoice) {
      setPaymentAmount(invoice.amountPaid.toString());
    }
    setError('');
    setSuccess('');
  };

  const handleUpdatePayment = () => {
    if (!selectedInvoice) return;

    const amount = parseFloat(paymentAmount);

    // Validation
    if (isNaN(amount) || amount < 0) {
      setError('Please enter a valid positive amount');
      return;
    }

    if (amount > selectedInvoice.grandTotal) {
      setError(`Amount cannot exceed grand total (${selectedInvoice.grandTotal.toLocaleString()} RWF)`);
      return;
    }

    setError('');
    onUpdatePayment(selectedInvoice.id, amount);
    setSuccess('Payment updated successfully');
    
    // Clear success message after 3 seconds
    setTimeout(() => setSuccess(''), 3000);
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

  return (
    <div className="h-full flex bg-gray-50">
      {/* Left Panel - Invoices List */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-200">
          <h3 className="text-sm text-gray-600 mb-1">Select Invoice</h3>
          <p className="text-xs text-gray-500">{invoices.length} invoices available</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {invoices.map(invoice => (
            <button
              key={invoice.id}
              onClick={() => handleInvoiceSelect(invoice.id)}
              className={`w-full text-left p-3 rounded-lg transition-all ${
                selectedInvoiceId === invoice.id
                  ? 'bg-[#e4f6de] ring-2 ring-[#267c38]'
                  : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="font-medium text-gray-800 text-sm">{invoice.id}</div>
                {getPaymentStatusBadge(invoice.status)}
              </div>
              <div className="text-xs text-gray-600 mb-1">{invoice.jobId}</div>
              <div className="flex justify-between items-center text-xs mt-2 pt-2 border-t border-gray-200">
                <span className="text-gray-500">Total:</span>
                <span className="font-medium text-gray-800">{invoice.grandTotal.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center text-xs mt-1">
                <span className="text-gray-500">Paid:</span>
                <span className="text-green-700">{invoice.amountPaid.toLocaleString()} RWF</span>
              </div>
            </button>
          ))}
          {invoices.length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No invoices</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Payment Form */}
      <div className="flex-1 overflow-y-auto">
        {selectedInvoice ? (
          <div className="max-w-2xl mx-auto p-6 space-y-6">
            {/* Success Message */}
            {success && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <p className="text-sm text-green-700">{success}</p>
              </div>
            )}

            {/* Invoice Summary Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-gray-800">Invoice Summary</h2>
                {getPaymentStatusBadge(selectedInvoice.status)}
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Invoice Number</span>
                  <span className="text-sm font-medium text-gray-800">{selectedInvoice.id}</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Job ID</span>
                  <span className="text-sm font-medium text-gray-800">{selectedInvoice.jobId}</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Client</span>
                  <span className="text-sm font-medium text-gray-800">{selectedInvoice.clientName}</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Vehicle</span>
                  <span className="text-sm font-medium text-gray-800">{selectedInvoice.vehiclePlate}</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Grand Total</span>
                  <span className="text-lg font-medium text-gray-800">
                    {selectedInvoice.grandTotal.toLocaleString()} RWF
                  </span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Current Amount Paid</span>
                  <span className="text-lg font-medium text-green-700">
                    {selectedInvoice.amountPaid.toLocaleString()} RWF
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-sm font-medium text-gray-700">Balance Due</span>
                  <span className={`text-xl font-medium ${
                    selectedInvoice.balanceDue > 0 ? 'text-red-700' : 'text-green-700'
                  }`}>
                    {selectedInvoice.balanceDue.toLocaleString()} RWF
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Form Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-gray-800 mb-4">Update Payment</h3>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Amount Paid (RWF) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => {
                      setPaymentAmount(e.target.value);
                      setError('');
                    }}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    max={selectedInvoice.grandTotal}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <p className="mt-1.5 text-xs text-gray-500">
                    Maximum: {selectedInvoice.grandTotal.toLocaleString()} RWF
                  </p>
                </div>

                {/* Quick Amount Buttons */}
                <div>
                  <label className="block text-sm text-gray-700 mb-2">Quick Actions</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPaymentAmount(selectedInvoice.balanceDue.toString())}
                      disabled={selectedInvoice.balanceDue === 0}
                      className="px-3 py-2 text-sm bg-gray-50 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Pay Balance ({selectedInvoice.balanceDue.toLocaleString()})
                    </button>
                    <button
                      onClick={() => setPaymentAmount((selectedInvoice.grandTotal / 2).toString())}
                      disabled={selectedInvoice.status === 'PAID'}
                      className="px-3 py-2 text-sm bg-gray-50 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Pay Half
                    </button>
                    <button
                      onClick={() => setPaymentAmount('0')}
                      className="px-3 py-2 text-sm bg-gray-50 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      Clear Payment
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleUpdatePayment}
                  className="w-full px-4 py-3 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors flex items-center justify-center gap-2"
                >
                  <DollarSign className="w-4 h-4" />
                  Update Payment
                </button>
              </div>
            </div>

            {/* Payment Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Enter the total amount paid to date, not just the new payment. 
                The system will automatically calculate the balance due and update the payment status.
              </p>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-1">Select an invoice to update payment</p>
              <p className="text-sm text-gray-400">Choose from the list on the left</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
