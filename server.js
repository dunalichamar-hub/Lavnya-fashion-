const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database(process.env.DB_FILE || 'lavnya.db');
db.exec(`
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, image TEXT DEFAULT '', description TEXT DEFAULT '', active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, customer TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, items TEXT NOT NULL, total REAL NOT NULL, payment TEXT DEFAULT 'Pending', status TEXT DEFAULT 'New', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
if (db.prepare('SELECT COUNT(*) n FROM products').get().n === 0) {
  const add=db.prepare('INSERT INTO products(name,price,image,description) VALUES(?,?,?,?)');
  add.run('Elegant Kurti Set',899,'','Comfortable everyday style');
  add.run('Printed Cotton Dress',699,'','Lightweight printed dress');
  add.run('Festive Suit Set',1499,'','A special-occasion look');
}
const adminUser = process.env.ADMIN_USER || 'Rahul';
const adminPass = process.env.ADMIN_PASSWORD;
if (!adminPass) console.warn('Set ADMIN_PASSWORD in your hosting environment before deployment.');
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(session({secret:process.env.SESSION_SECRET || 'change-this-session-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:8*60*60*1000}}));
app.use(express.static(path.join(__dirname,'public')));
const auth=(req,res,next)=>req.session.admin?next():res.status(401).json({error:'Please log in as admin.'});

app.get('/api/products',(req,res)=>res.json(db.prepare('SELECT id,name,price,image,description FROM products WHERE active=1 ORDER BY id DESC').all()));
app.post('/api/orders',(req,res)=>{
  const {customer,phone,address,items}=req.body||{};
  if(!customer||!phone||!address||!Array.isArray(items)||!items.length) return res.status(400).json({error:'Please complete all order details.'});
  let total=0, verified=[];
  for(const item of items){
    const p=db.prepare('SELECT id,name,price FROM products WHERE id=? AND active=1').get(Number(item.id));
    const qty=Math.max(1,Math.min(20,Number(item.qty)||1));
    if(!p) return res.status(400).json({error:'A selected product is unavailable.'});
    total+=p.price*qty; verified.push({id:p.id,name:p.name,price:p.price,qty});
  }
  const result=db.prepare('INSERT INTO orders(customer,phone,address,items,total) VALUES(?,?,?,?,?)').run(customer,phone,address,JSON.stringify(verified),total);
  res.json({ok:true,orderId:result.lastInsertRowid,total});
});
app.post('/api/admin/login',async(req,res)=>{
  if(!adminPass) return res.status(503).json({error:'Admin password is not configured by the site owner yet.'});
  const {username,password}=req.body||{};
  if(username!==adminUser || !(await bcrypt.compare(password||'',await bcrypt.hash(adminPass,10)))) return res.status(401).json({error:'Incorrect login details.'});
  req.session.admin=true; res.json({ok:true});
});
app.post('/api/admin/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/admin/orders',auth,(req,res)=>res.json(db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(o=>({...o,items:JSON.parse(o.items)}))));
app.patch('/api/admin/orders/:id',auth,(req,res)=>{
  const {status,payment}=req.body||{};
  const statuses=['New','Confirmed','Packed','Shipped','Delivered','Cancelled'];
  const payments=['Pending','Paid','Failed'];
  if(status && !statuses.includes(status)) return res.status(400).json({error:'Invalid order status.'});
  if(payment && !payments.includes(payment)) return res.status(400).json({error:'Invalid payment status.'});
  db.prepare('UPDATE orders SET status=COALESCE(?,status), payment=COALESCE(?,payment) WHERE id=?').run(status||null,payment||null,Number(req.params.id));
  res.json({ok:true});
});
app.post('/api/admin/products',auth,(req,res)=>{
  const {name,price,image,description}=req.body||{};
  if(!name||!(Number(price)>0)) return res.status(400).json({error:'Enter a product name and valid price.'});
  const r=db.prepare('INSERT INTO products(name,price,image,description) VALUES(?,?,?,?)').run(name,Number(price),image||'',description||'');
  res.json({id:r.lastInsertRowid});
});
app.delete('/api/admin/products/:id',auth,(req,res)=>{db.prepare('UPDATE products SET active=0 WHERE id=?').run(Number(req.params.id));res.json({ok:true});});
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`Lavnya Fashion running on ${port}`));