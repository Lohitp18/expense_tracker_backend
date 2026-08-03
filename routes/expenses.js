const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

// Apply auth middleware to all expense routes
router.use(auth);

// GET /api/expenses?month=2026-08  -> all expenses for that month, or all if no query
router.get('/', async (req, res) => {
  try {
    const { month } = req.query;
    const filter = { user: req.user.id };
    if (month) {
      // month like "2026-08" -> match date strings starting with it
      filter.date = { $regex: `^${month}` };
    }
    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch expenses', details: err.message });
  }
});

// GET /api/expenses/summary?month=2026-08 -> day-wise totals + category totals
router.get('/summary', async (req, res) => {
  try {
    const { month } = req.query;
    const filter = { user: req.user.id };
    if (month) {
      filter.date = { $regex: `^${month}` };
    }
    const expenses = await Expense.find(filter);

    const byDay = {};
    const byCategory = {};
    let total = 0;

    for (const e of expenses) {
      byDay[e.date] = (byDay[e.date] || 0) + e.amount;
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
      total += e.amount;
    }

    res.json({ total, byDay, byCategory });
  } catch (err) {
    res.status(500).json({ error: 'Failed to build summary', details: err.message });
  }
});

// POST /api/expenses -> add a new expense
router.post('/', async (req, res) => {
  try {
    const { category, amount, note, date } = req.body;
    if (!category || amount === undefined || !date) {
      return res.status(400).json({ error: 'category, amount and date are required' });
    }
    const expense = new Expense({
      category,
      amount,
      note,
      date,
      user: req.user.id, // scope to current user
    });
    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: 'Failed to add expense', details: err.message });
  }
});

// PUT /api/expenses/:id -> edit an expense
router.put('/:id', async (req, res) => {
  try {
    const { category, amount, note, date } = req.body;
    const updated = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id }, // ensure user owns the expense
      { category, amount, note, date },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Expense not found or unauthorized' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: 'Failed to update expense', details: err.message });
  }
});

// DELETE /api/expenses/:id -> delete an expense
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user.id }); // ensure user owns the expense
    if (!deleted) return res.status(404).json({ error: 'Expense not found or unauthorized' });
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete expense', details: err.message });
  }
});

module.exports = router;
