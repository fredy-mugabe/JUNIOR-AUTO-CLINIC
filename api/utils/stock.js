const supabase = require('../config/supabase');

async function getStockBalance(stockItemId) {
  const { data, error } = await supabase
    .from('stock_movements')
    .select('quantity, movement_type')
    .eq('stock_item_id', stockItemId);

  if (error) {
    throw new Error(error.message);
  }

  const balance = data.reduce((sum, row) => {
    return sum + (row.movement_type === 'IN' ? row.quantity : -row.quantity);
  }, 0);

  return balance;
}

async function ensureJobEditable(jobId) {
  const { data: job, error } = await supabase
    .from('jobs')
    .select('status, stock_done_at')
    .eq('id', jobId)
    .single();

  if (error || !job) {
    throw new Error('Job not found');
  }

  if (job.stock_done_at) {
    throw new Error('Job stock is locked (DONE already submitted)');
  }

  if (['INVOICED', 'PAID', 'PARTIALLY_PAID', 'STOCK_CONFIRMED'].includes(job.status)) {
    throw new Error('Job stock is locked after invoicing or confirmation');
  }

  return job.status;
}

module.exports = { getStockBalance, ensureJobEditable };

