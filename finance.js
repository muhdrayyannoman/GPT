const express = require('express');
const db = require('../db');
const { positiveAmount } = require('../validation');
const router = express.Router();
router.get('/dashboard', (req,res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0,7);
  const totals = db.prepare(`SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) income, COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) expenses FROM transactions WHERE user_id=? AND substr(date,1,7)=?`).get(req.session.userId,month);
  const categories = db.prepare(`SELECT category, SUM(amount) amount FROM transactions WHERE user_id=? AND type='expense' AND substr(date,1,7)=? GROUP BY category ORDER BY amount DESC`).all(req.session.userId,month);
  const trend = db.prepare(`SELECT substr(date,1,7) month, SUM(CASE WHEN type='income' THEN amount ELSE -amount END) net FROM transactions WHERE user_id=? AND date>=date('now','start of month','-5 months') GROUP BY substr(date,1,7) ORDER BY month`).all(req.session.userId);
  const goals = db.prepare(`SELECT g.id,g.title,g.target_amount,COALESCE(SUM(d.amount),0) saved FROM goals g LEFT JOIN goal_deposits d ON d.goal_id=g.id AND d.user_id=g.user_id WHERE g.user_id=? GROUP BY g.id`).all(req.session.userId);
  const food = categories.find(c=>c.category==='food');
  const spent = totals.expenses;
  let tip = spent > 0 ? `Your top spending category is ${categories[0].category} (${Math.round(categories[0].amount/spent*100)}% of expenses).` : 'Add your first expense to see a helpful spending insight.';
  if (food && spent > 0 && food.amount/spent >= .4) tip = `Food makes up ${Math.round(food.amount/spent*100)}% of your expenses this month. Consider setting a weekly food limit.`;
  res.json({month,totals:{...totals,balance:totals.income-totals.expenses},categories,trend,goals,tip});
});
router.post('/budget', (req,res) => {
  const income = positiveAmount(req.body.monthlyIncome);
  if (!income) return res.status(400).json({error:'Enter a monthly income greater than zero.'});
  res.json({income,needs:Math.round(income*.5*100)/100,wants:Math.round(income*.3*100)/100,savings:Math.round(income*.2*100)/100});
});
router.post('/zakat', (req,res) => {
  const savings = Number(req.body.savings), gold = Number(req.body.goldValue), silver = Number(req.body.silverValue), debts = Number(req.body.debts), nisab = Number(req.body.nisab);
  const values = [savings,gold,silver,debts,nisab];
  if (values.some(v=>!Number.isFinite(v)||v<0||v>1_000_000_000)) return res.status(400).json({error:'All values must be valid non-negative amounts.'});
  if (nisab <= 0) return res.status(400).json({error:'Enter the nisab threshold you want to use.'});
  const zakatable = Math.max(0,savings+gold+silver-debts);
  const eligible = zakatable >= nisab;
  res.json({assets:savings+gold+silver,debts,zakatable,nisab,eligible,zakat:eligible?Math.round(zakatable*.025*100)/100:0,rate:.025});
});
module.exports = router;
