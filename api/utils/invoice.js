// Invoice calculation helpers

const VAT_RATE = 18.00; // Fixed at 18% per PRD

/**
 * Calculate invoice totals
 * @param {number} subtotal - Subtotal before VAT
 * @returns {Object} { subtotal, vatRate, vatAmount, grandTotal }
 */
function calculateInvoiceTotals(subtotal) {
  const vatAmount = (subtotal * VAT_RATE) / 100;
  const grandTotal = subtotal + vatAmount;
  
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    vatRate: VAT_RATE,
    vatAmount: parseFloat(vatAmount.toFixed(2)),
    grandTotal: parseFloat(grandTotal.toFixed(2)),
  };
}

/**
 * Determine payment status based on amount paid and grand total.
 * Payment status is strictly derived from these two values; invalid combinations are not allowed.
 * @param {number} amountPaid - Amount paid
 * @param {number} grandTotal - Grand total
 * @returns {string} 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'
 */
function determinePaymentStatus(amountPaid, grandTotal) {
  if (amountPaid <= 0) {
    return 'UNPAID';
  } else if (amountPaid >= grandTotal) {
    return 'PAID';
  } else {
    return 'PARTIALLY_PAID';
  }
}

/**
 * Generate invoice number (simple sequential)
 * Format: INV-YYYY-MM-XXXX (e.g., INV-2025-01-0001)
 * @param {number} sequence - Sequence number
 * @returns {string} Invoice number
 */
function generateInvoiceNumber(sequence = 1) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(sequence).padStart(4, '0');
  return `INV-${year}-${month}-${seq}`;
}

module.exports = {
  VAT_RATE,
  calculateInvoiceTotals,
  determinePaymentStatus,
  generateInvoiceNumber,
};
