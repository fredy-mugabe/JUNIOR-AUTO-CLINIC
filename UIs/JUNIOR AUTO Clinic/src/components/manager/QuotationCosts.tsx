import { Job } from '../ReceptionistDashboard';
import type { Quotation, QuotationItemType } from '../../App';

interface QuotationCostsProps {
  job: Job;
  quotation: Quotation | null;
  onUpdateQuotation: (updater: (current: Quotation | null) => Quotation) => void;
}

export function QuotationCosts({ job, quotation, onUpdateQuotation }: QuotationCostsProps) {
  const q = quotation || {
    jobId: job.id,
    status: 'DRAFT' as const,
    notes: '',
    items: [],
    labourTotal: 0,
    externalTotal: 0,
    subtotal: 0,
    vatAmount: 0,
    grandTotal: 0,
  };

  const recalcTotals = (items = q.items) => {
    let labourTotal = 0;
    let externalTotal = 0;
    let subtotal = 0;

    items.forEach((item) => {
      subtotal += item.lineTotal;
      if (item.type === 'LABOR') labourTotal += item.lineTotal;
      if (item.type === 'EXTERNAL') externalTotal += item.lineTotal;
    });

    const vatAmount = Math.round(subtotal * 0.18 * 100) / 100;
    const grandTotal = Math.round((subtotal + vatAmount) * 100) / 100;

    return { labourTotal, externalTotal, subtotal, vatAmount, grandTotal };
  };

  const handleAddItem = (type: QuotationItemType) => {
    const description = window.prompt('Description for this item?');
    if (!description) return;
    const qtyStr = window.prompt('Quantity?', '1');
    const qty = Number(qtyStr || '1');
    if (!qty || qty <= 0) return;
    const priceStr = window.prompt('Unit price (RWF)?', '0');
    const unitPrice = Number(priceStr || '0');
    if (unitPrice < 0) return;

    const lineTotal = Math.round(qty * unitPrice * 100) / 100;

    onUpdateQuotation((current) => {
      const base = current || q;
      const items = [
        ...base.items,
        {
          id: `QIT-${base.items.length + 1}`,
          type,
          description,
          quantity: qty,
          unitPrice,
          lineTotal,
        },
      ];
      const totals = recalcTotals(items);
      return { ...base, items, ...totals };
    });
  };

  const handleDeleteItem = (id: string) => {
    onUpdateQuotation((current) => {
      const base = current || q;
      const items = base.items.filter((it) => it.id !== id);
      const totals = recalcTotals(items);
      return { ...base, items, ...totals };
    });
  };

  const handleEditItem = (id: string) => {
    const item = q.items.find((it) => it.id === id);
    if (!item) return;
    const desc = window.prompt('Description?', item.description) ?? item.description;
    const qtyStr = window.prompt('Quantity?', String(item.quantity)) ?? String(item.quantity);
    const qty = Number(qtyStr || item.quantity);
    if (!qty || qty <= 0) return;
    const priceStr = window.prompt('Unit price (RWF)?', String(item.unitPrice)) ?? String(item.unitPrice);
    const unitPrice = Number(priceStr || item.unitPrice);
    if (unitPrice < 0) return;
    const lineTotal = Math.round(qty * unitPrice * 100) / 100;

    onUpdateQuotation((current) => {
      const base = current || q;
      const items = base.items.map((it) =>
        it.id === id ? { ...it, description: desc, quantity: qty, unitPrice, lineTotal } : it
      );
      const totals = recalcTotals(items);
      return { ...base, items, ...totals };
    });
  };

  const handleNotesChange = (notes: string) => {
    onUpdateQuotation((current) => {
      const base = current || q;
      return { ...base, notes };
    });
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-gray-800">Quotation</h2>
          <p className="text-xs text-gray-500 mt-1">
            Manager-only quotation. Does not affect stock or real invoice.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleAddItem('STOCK')}
            className="px-3 py-1.5 text-xs rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200"
          >
            Add Stock Item
          </button>
          <button
            type="button"
            onClick={() => handleAddItem('LABOR')}
            className="px-3 py-1.5 text-xs rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200"
          >
            Add Labor
          </button>
          <button
            type="button"
            onClick={() => handleAddItem('EXTERNAL')}
            className="px-3 py-1.5 text-xs rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200"
          >
            Add External
          </button>
        </div>
      </div>

      {/* Items Table */}
      <div className="overflow-x-auto border border-gray-100 rounded-lg mb-4">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left text-gray-600">Type</th>
              <th className="px-3 py-2 text-left text-gray-600">Description</th>
              <th className="px-3 py-2 text-right text-gray-600">Qty</th>
              <th className="px-3 py-2 text-right text-gray-600">Unit Price</th>
              <th className="px-3 py-2 text-right text-gray-600">Line Total</th>
              <th className="px-3 py-2 text-right text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {q.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-4 text-center text-gray-400">
                  No quotation items yet. Use the buttons above to add items.
                </td>
              </tr>
            ) : (
              q.items.map((item) => (
                <tr key={item.id} className="border-t border-gray-100">
                  <td className="px-3 py-2 text-gray-700">{item.type}</td>
                  <td className="px-3 py-2 text-gray-700">{item.description}</td>
                  <td className="px-3 py-2 text-right text-gray-700">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-700">
                    {item.unitPrice.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-900 font-medium">
                    {item.lineTotal.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleEditItem(item.id)}
                      className="text-xs text-[#267c38] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500">Labor Total</div>
          <div className="text-gray-800 font-medium">
            {q.labourTotal.toLocaleString()} RWF
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500">External Total</div>
          <div className="text-gray-800 font-medium">
            {q.externalTotal.toLocaleString()} RWF
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500">Subtotal</div>
          <div className="text-gray-800 font-medium">
            {q.subtotal.toLocaleString()} RWF
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-700 mb-1">Notes</label>
          <textarea
            rows={3}
            value={q.notes || ''}
            onChange={(e) => handleNotesChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
            placeholder="Internal notes about this quotation..."
          />
        </div>
        <div className="w-full md:w-64 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">VAT (18%)</span>
            <span className="text-gray-800">
              {q.vatAmount.toLocaleString()} RWF
            </span>
          </div>
          <div className="flex items-center justify-between text-sm font-semibold border-t border-gray-200 pt-2">
            <span className="text-gray-800">Estimated Total</span>
            <span className="text-gray-900">
              {q.grandTotal.toLocaleString()} RWF
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}