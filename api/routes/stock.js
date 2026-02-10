const express = require('express');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/roles');
const { getStockBalance, ensureJobEditable } = require('../utils/stock');

const router = express.Router();

// Utility: fetch balances for many items
async function getBalancesForItems(itemIds) {
  if (itemIds.length === 0) return {};
  const { data, error } = await supabase
    .from('stock_movements')
    .select('stock_item_id, quantity, movement_type')
    .in('stock_item_id', itemIds);

  if (error) throw new Error(error.message);

  const balances = {};
  data.forEach(row => {
    const delta = row.movement_type === 'IN' ? row.quantity : -row.quantity;
    balances[row.stock_item_id] = (balances[row.stock_item_id] || 0) + delta;
  });
  return balances;
}

// POST /stock-items - create stock item with optional initial quantity
router.post('/stock-items', requireAuth, requireRole(ROLES.STOREKEEPER), async (req, res) => {
  try {
    const { name, category, unitPrice, initialQuantity = 0 } = req.body;

    if (!name || !name.trim() || !category || !category.trim()) {
      return res.status(400).json({ error: 'Name and category are required' });
    }
    const priceNum = parseFloat(unitPrice);
    if (isNaN(priceNum) || priceNum < 0) {
      return res.status(400).json({ error: 'unitPrice must be >= 0' });
    }
    const qtyNum = parseInt(initialQuantity, 10) || 0;
    if (qtyNum < 0) {
      return res.status(400).json({ error: 'initialQuantity must be >= 0' });
    }

    const { data: item, error: itemError } = await supabase
      .from('stock_items')
      .insert({
        name: name.trim(),
        category: category.trim(),
        unit_price: priceNum,
      })
      .select()
      .single();

    if (itemError) {
      return res.status(400).json({ error: itemError.message });
    }

    // Record initial quantity as IN movement
    if (qtyNum > 0) {
      await supabase
        .from('stock_movements')
        .insert({
          stock_item_id: item.id,
          movement_type: 'IN',
          quantity: qtyNum,
          note: 'Initial stock',
        });
    }

    const balance = await getStockBalance(item.id);
    res.status(201).json({ ...item, balance });
  } catch (err) {
    console.error('Create stock item error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /stock-items - list items with balance
router.get('/stock-items', requireAuth, requireRole(ROLES.STOREKEEPER, ROLES.MANAGER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const { data: items, error } = await supabase
      .from('stock_items')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    const balances = await getBalancesForItems(items.map(i => i.id));
    const result = items.map(i => ({ ...i, balance: balances[i.id] || 0 }));
    res.json(result);
  } catch (err) {
    console.error('List stock items error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /stock-movements - record IN/OUT
router.post('/stock-movements', requireAuth, requireRole(ROLES.STOREKEEPER), async (req, res) => {
  try {
    const { stockItemId, movementType, quantity, note } = req.body;
    if (!stockItemId || !movementType || !quantity) {
      return res.status(400).json({ error: 'stockItemId, movementType, quantity are required' });
    }
    if (!['IN', 'OUT'].includes(movementType)) {
      return res.status(400).json({ error: 'movementType must be IN or OUT' });
    }
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'quantity must be > 0' });
    }

    if (movementType === 'OUT') {
      const balance = await getStockBalance(stockItemId);
      if (balance - qty < 0) {
        return res.status(400).json({ error: 'Negative stock prevented' });
      }
    }

    const { data, error } = await supabase
      .from('stock_movements')
      .insert({
        stock_item_id: stockItemId,
        movement_type: movementType,
        quantity: qty,
        note: note?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    const balance = await getStockBalance(stockItemId);
    res.status(201).json({ ...data, balance });
  } catch (err) {
    console.error('Create stock movement error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /stock-movements - list movements
router.get('/stock-movements', requireAuth, requireRole(ROLES.STOREKEEPER, ROLES.ACCOUNTANT, ROLES.MANAGER), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stock_movements')
      .select(`
        id,
        stock_item_id,
        movement_type,
        quantity,
        note,
        created_at,
        stock_items (name, category)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json(data.map(m => ({
      id: m.id,
      stock_item_id: m.stock_item_id,
      stock_item_name: m.stock_items?.name,
      category: m.stock_items?.category,
      movement_type: m.movement_type,
      quantity: m.quantity,
      note: m.note,
      created_at: m.created_at,
    })));
  } catch (err) {
    console.error('List stock movements error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /jobs/:jobId/stock - list job stock lines
router.get('/jobs/:jobId/stock', requireAuth, requireRole(ROLES.STOREKEEPER, ROLES.MANAGER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) return res.status(400).json({ error: 'Invalid job ID' });

    const { data, error } = await supabase
      .from('job_stock')
      .select(`
        id, job_id, stock_item_id, item_name, quantity, unit_price, source, created_at, updated_at
      `)
      .eq('job_id', jobId)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });

    res.json(data);
  } catch (err) {
    console.error('List job stock error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/stock - issue stock to job
router.post('/jobs/:jobId/stock', requireAuth, requireRole(ROLES.STOREKEEPER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) return res.status(400).json({ error: 'Invalid job ID' });

    // Check job status - must be AWAITING_STOCK
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('status')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.status !== 'AWAITING_STOCK') {
      return res.status(400).json({ error: 'Stock can only be issued when job status is AWAITING_STOCK' });
    }

    const { source, stockItemId, itemName, quantity, unitPrice } = req.body;
    if (!source || !['STOCK', 'OUTSIDE'].includes(source)) {
      return res.status(400).json({ error: 'source must be STOCK or OUTSIDE' });
    }
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'quantity must be > 0' });
    }

    await ensureJobEditable(jobId);

    let insertPayload = {
      job_id: jobId,
      quantity: qty,
      source,
    };

    if (source === 'STOCK') {
      if (!stockItemId) {
        return res.status(400).json({ error: 'stockItemId is required for STOCK source' });
      }
      const balance = await getStockBalance(stockItemId);
      if (balance - qty < 0) {
        return res.status(400).json({ error: 'Insufficient stock' });
      }

      // Fetch stock item for price/name
      const { data: stockItem, error: stockError } = await supabase
        .from('stock_items')
        .select('id, name, unit_price')
        .eq('id', stockItemId)
        .single();
      if (stockError || !stockItem) {
        return res.status(400).json({ error: 'Invalid stockItemId' });
      }

      insertPayload.stock_item_id = stockItemId;
      insertPayload.item_name = stockItem.name;
      insertPayload.unit_price = stockItem.unit_price;

      // Insert job stock
      const { data: jobStock, error: jobStockError } = await supabase
        .from('job_stock')
        .insert(insertPayload)
        .select()
        .single();

      if (jobStockError) {
        return res.status(400).json({ error: jobStockError.message });
      }

      // Deduct stock via movement OUT
      await supabase.from('stock_movements').insert({
        stock_item_id: stockItemId,
        job_id: jobId,
        movement_type: 'OUT',
        quantity: qty,
        note: `Job #${jobId} issue`,
      });

      const balanceAfter = await getStockBalance(stockItemId);
      return res.status(201).json({ ...jobStock, balance: balanceAfter });
    } else {
      // OUTSIDE source
      if (!itemName || !itemName.trim()) {
        return res.status(400).json({ error: 'itemName is required for OUTSIDE source' });
      }
      const priceNum = parseFloat(unitPrice);
      if (isNaN(priceNum) || priceNum < 0) {
        return res.status(400).json({ error: 'unitPrice must be >= 0 for OUTSIDE source' });
      }

      insertPayload.item_name = itemName.trim();
      insertPayload.unit_price = priceNum;
      insertPayload.stock_item_id = null;

      const { data: jobStock, error: jobStockError } = await supabase
        .from('job_stock')
        .insert(insertPayload)
        .select()
        .single();

      if (jobStockError) {
        return res.status(400).json({ error: jobStockError.message });
      }

      return res.status(201).json(jobStock);
    }
  } catch (err) {
    console.error('Create job stock error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /jobs/:jobId/stock/:id - update quantity/note before invoicing; price immutable
router.patch('/jobs/:jobId/stock/:id', requireAuth, requireRole(ROLES.STOREKEEPER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    const jobStockId = parseInt(req.params.id, 10);
    if (isNaN(jobId) || isNaN(jobStockId)) return res.status(400).json({ error: 'Invalid IDs' });

    await ensureJobEditable(jobId);

    const { data: existing, error: fetchError } = await supabase
      .from('job_stock')
      .select('*')
      .eq('id', jobStockId)
      .eq('job_id', jobId)
      .single();

    if (fetchError || !existing) {
      return res.status(404).json({ error: 'Job stock not found' });
    }

    const updates = {};
    if (req.body.quantity !== undefined) {
      const qty = parseInt(req.body.quantity, 10);
      if (isNaN(qty) || qty <= 0) return res.status(400).json({ error: 'quantity must be > 0' });
      updates.quantity = qty;
    }
    if (req.body.note !== undefined) {
      updates.note = req.body.note?.trim() || null;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    // If stock source and quantity changed, adjust stock movements
    if (existing.source === 'STOCK' && updates.quantity !== undefined && updates.quantity !== existing.quantity) {
      const delta = updates.quantity - existing.quantity;
      if (delta > 0) {
        const balance = await getStockBalance(existing.stock_item_id);
        if (balance - delta < 0) {
          return res.status(400).json({ error: 'Insufficient stock for increase' });
        }
        await supabase.from('stock_movements').insert({
          stock_item_id: existing.stock_item_id,
          job_id: jobId,
          movement_type: 'OUT',
          quantity: delta,
          note: `Job #${jobId} issue adjustment`,
        });
      } else if (delta < 0) {
        await supabase.from('stock_movements').insert({
          stock_item_id: existing.stock_item_id,
          job_id: jobId,
          movement_type: 'IN',
          quantity: Math.abs(delta),
          note: `Job #${jobId} return adjustment`,
        });
      }
    }

    const { data: updated, error: updateError } = await supabase
      .from('job_stock')
      .update(updates)
      .eq('id', jobStockId)
      .select()
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    res.json(updated);
  } catch (err) {
    console.error('Update job stock error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

