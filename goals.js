const express = require('express');
const db = require('../db');
const { cleanText, validDate, positiveAmount } = require('../validation');
const router = express.Router();
const listSql = `SELECT g.*, COALESCE(SUM(d.amount),0) AS saved FROM goals g LEFT JOIN goal_deposits d ON d.goal_id=g.id AND d.user_id=g.user_id WHERE g.user_id=? GROUP BY g.id ORDER BY g.created_at DESC`;
router.get('/', (req,res) => res.json({ goals: db.prepare(listSql).all(req.session.userId) }));
router.post('/', (req,res) => {
  const title = cleanText(req.body.title,80), target = positiveAmount(req.body.target_amount), deadline = req.body.deadline;
  if (title.length < 2 || !target || !validDate(deadline) || deadline < new Date().toISOString().slice(0,10)) return res.status(400).json({error:'Enter a goal name, positive target and a future deadline.'});
  const result = db.prepare('INSERT INTO goals(user_id,title,target_amount,deadline) VALUES(?,?,?,?)').run(req.session.userId,title,target,deadline);
  res.status(201).json({goal:db.prepare(listSql).all(req.session.userId).find(g=>g.id===Number(result.lastInsertRowid))});
});
router.post('/:id/deposits', (req,res) => {
  const goalId = Number(req.params.id), amount = positiveAmount(req.body.amount), date = req.body.date || new Date().toISOString().slice(0,10), note = cleanText(req.body.note,160);
  const goal = db.prepare('SELECT * FROM goals WHERE id=? AND user_id=?').get(goalId,req.session.userId);
  if (!goal) return res.status(404).json({error:'Goal not found.'});
  if (!amount || !validDate(date)) return res.status(400).json({error:'Enter a valid deposit amount and date.'});
  const deposit = db.transaction(() => db.prepare('INSERT INTO goal_deposits(goal_id,user_id,amount,date,note) VALUES(?,?,?,?,?)').run(goalId,req.session.userId,amount,date,note));
  deposit();
  res.status(201).json({goal:db.prepare(listSql).all(req.session.userId).find(g=>g.id===goalId)});
});
router.delete('/:id', (req,res) => {
  const result = db.prepare('DELETE FROM goals WHERE id=? AND user_id=?').run(Number(req.params.id),req.session.userId);
  if (!result.changes) return res.status(404).json({error:'Goal not found.'});
  res.json({message:'Goal deleted.'});
});
module.exports = router;
