require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./src/db');
(async()=>{
  const email='demo@paisaplan.app';
  let user=db.prepare('SELECT id FROM users WHERE email=?').get(email);
  if(!user){
    const hash=await bcrypt.hash('PaisaPlanDemo2026!',12);
    const result=db.prepare('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)').run('Demo User',email,hash);
    user={id:Number(result.lastInsertRowid)};
  }
  const txCount=db.prepare('SELECT COUNT(*) count FROM transactions WHERE user_id=?').get(user.id).count;
  if(!txCount){
    const add=db.prepare('INSERT INTO transactions(user_id,type,amount,category,date,note) VALUES(?,?,?,?,?,?)');
    const month=new Date().toISOString().slice(0,7);
    const samples=[
      ['income',45000,'salary',`${month}-01`,'Monthly stipend'],['expense',6200,'food',`${month}-03`,'Groceries and meals'],['expense',1800,'transport',`${month}-05`,'Bus and rides'],['expense',3500,'education',`${month}-08`,'Books and stationery'],['expense',2200,'bills',`${month}-11`,'Mobile and internet'],['income',7500,'freelance',`${month}-13`,'Design project'],['expense',1400,'food',`${month}-15`,'Lunch with friends'],['expense',900,'other',`${month}-17`,'Personal items']
    ];
    const insert=db.transaction(rows=>rows.forEach(row=>add.run(user.id,...row)));
    insert(samples);
  }
  const goalCount=db.prepare('SELECT COUNT(*) count FROM goals WHERE user_id=?').get(user.id).count;
  if(!goalCount){
    const add=db.prepare('INSERT INTO goals(user_id,title,target_amount,deadline) VALUES(?,?,?,?)');
    const g1=Number(add.run(user.id,'Laptop fund',50000,`${new Date().getFullYear()+1}-06-30`).lastInsertRowid);
    const g2=Number(add.run(user.id,'Emergency cushion',20000,`${new Date().getFullYear()+1}-03-31`).lastInsertRowid);
    const dep=db.prepare('INSERT INTO goal_deposits(goal_id,user_id,amount,date,note) VALUES(?,?,?,?,?)');
    dep.run(g1,user.id,8500,new Date().toISOString().slice(0,10),'First savings');
    dep.run(g2,user.id,4000,new Date().toISOString().slice(0,10),'Starter deposit');
  }
  console.log('Demo data is ready.');
  console.log('Email: demo@paisaplan.app');
  console.log('Password: PaisaPlanDemo2026!');
  db.close();
})().catch(err=>{console.error(err);process.exit(1)});
