require('dotenv').config();
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./src/db');
const { requireAuth, csrf } = require('./src/middleware');
const authRoutes = require('./src/routes/auth');
const transactionRoutes = require('./src/routes/transactions');
const goalRoutes = require('./src/routes/goals');
const financeRoutes = require('./src/routes/finance');

const app = express();
const isProd = process.env.NODE_ENV === 'production';
if (isProd && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) throw new Error('SESSION_SECRET must be at least 32 characters in production.');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'], styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"], fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"]
} }}));
app.use(express.json({limit:'20kb'}));
app.use(express.urlencoded({extended:false,limit:'20kb'}));
app.use(session({
  name:'paisaplan.sid', secret:process.env.SESSION_SECRET || 'development-only-change-this-secret-before-deploying',
  store:new SQLiteStore({db:'sessions.sqlite',dir:path.resolve('./data'),concurrentDB:true}),
  resave:false,saveUninitialized:false, rolling:true,
  cookie:{httpOnly:true,secure:isProd,sameSite:'strict',maxAge:1000*60*60*24*7}
}));
app.use('/api/auth', rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many attempts. Please wait and try again.'}}));
app.use('/api/auth', authRoutes);
app.get('/api/health', (req,res)=>res.json({status:'ok',app:'PaisaPlan'}));
app.use('/api', requireAuth, csrf);
app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api', (req,res)=>res.status(404).json({error:'API route not found.'}));
app.use(express.static(path.join(__dirname,'public'),{extensions:['html'],maxAge:isProd?'1h':0}));
app.get('/{*splat}', (req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.use((err,req,res,next)=>{
  if (res.headersSent) return next(err);
  if (!isProd) console.error(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({error:'Request body must be valid JSON.'});
  if (err.type === 'entity.too.large') return res.status(413).json({error:'Request body is too large.'});
  res.status(500).json({error:'Something went wrong. Please try again.'});
});
const port = Number(process.env.PORT)||3000;
app.listen(port,()=>console.log(`PaisaPlan is running at http://localhost:${port}`));
