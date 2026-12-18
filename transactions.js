const express = require('express');
const db = require('../db');
const { cleanText, validDate, positiveAmount, EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require('../validation');
const router = express.Router();
function parse(body) {
  const type = body.type;
  const amount = positiveAmount(body.amount);
  const category = body.category;
  const allowed = type === 'income' ? INCOME_CATEGORIES : type === 'expense' ? EXPENSE_CATEGORIES : [];
  if (!amount || !allowed.includes(category) || !validDate(body.date)) return { error: 'Check the amount, category and date.' };
  return { value: { type, amount, category, date: body.date, note: cleanText(body.note, 240) } };
}
router.get('/', (req,res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0,7);
  const rows = db.prepare(`SELECT * FROM transactions WHERE user_id=? AND substr(date,1,7)=? ORDER BY date DESC,id DESC`).all(req.session.userId,month);
  res.json({ transactions: rows, month });
});
router.post('/', (req,res) => {
  const parsed = parse(req.body); if (parsed.error) return res.status(400).json({error:parsed.error});
  const t = parsed.value;
  const result = db.prepare('INSERT INTO transactions(user_id,type,amount,category,date,note) VALUES(?,?,?,?,?,?)').run(req.session.userId,t.type,t.amount,t.category,t.date,t.note);
  res.status(201).json({ transaction: db.prepare('SELECT * FROM transactions WHERE id=? AND user_id=?').get(result.lastInsertRowid,req.session.userId) });
});
router.put('/:id', (req,res) => {
  const parsed = parse(req.body); if (parsed.error) return res.status(400).json({error:parsed.error});
  const t = parsed.value;
  const result = db.prepare('UPDATE transactions SET type=?,amount=?,category=?,date=?,note=? WHERE id=? AND user_id=?').run(t.type,t.amount,t.category,t.date,t.note,Number(req.params.id),req.session.userId);
  if (!result.changes) return res.status(404).json({error:'Transaction not found.'});
  res.json({ transaction: db.prepare('SELECT * FROM transactions WHERE id=? AND user_id=?').get(Number(req.params.id),req.session.userId) });
});
router.delete('/:id', (req,res) => {
  const result = db.prepare('DELETE FROM transactions WHERE id=? AND user_id=?').run(Number(req.params.id),req.session.userId);
  if (!result.changes) return res.status(404).json({error:'Transaction not found.'});
  res.json({message:'Transaction deleted.'});
});
module.exports = router;
