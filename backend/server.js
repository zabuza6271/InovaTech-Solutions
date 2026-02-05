import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import path from 'path';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const __dirname = path.resolve();
const DB_PATH = './db.json';
const UPLOAD_DIR = path.join(__dirname, 'uploads', 'tickets');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function loadDB(){ if(!fs.existsSync(DB_PATH)) return { users: [], items: [], tickets: [], records: [] }; try { return JSON.parse(fs.readFileSync(DB_PATH)); } catch(e){ console.error('db parse error', e); return { users: [], items: [], tickets: [], records: [] }; } }
function saveDB(db){ fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }

function normalizeCpf(cpf){ return (cpf||'').replace(/\D/g,''); }

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `ticket-${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// nodemailer transporter: prefer real SMTP if configured
let transporter;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  console.log('Using SMTP transporter for real emails.');
} else {
  transporter = nodemailer.createTransport({ jsonTransport: true });
  console.log('Using JSON transporter (no real SMTP configured). Emails will be printed to console.');
}

// seed admin and sample users
(function seed(){
  const db = loadDB();
  const adminCpf = '00000000000';
  if(!db.users) db.users = [];
  if(!db.users.find(u => u.cpf === adminCpf)){
    db.users.push({ id: uuidv4(), cpf: adminCpf, name: 'Administrator', role: 'admin', createdAt: new Date().toISOString() });
  }
  // optional sample employee and visitor
  if(!db.users.find(u=>u.cpf==='11111111111')) db.users.push({ id: uuidv4(), cpf:'11111111111', name:'Funcionario Demo', role:'employee', createdAt: new Date().toISOString() });
  if(!db.users.find(u=>u.cpf==='22222222222')) db.users.push({ id: uuidv4(), cpf:'22222222222', name:'Visitante Demo', role:'visitor', createdAt: new Date().toISOString() });
  saveDB(db);
})();

// Users
app.post('/api/users/register', (req, res) => {
  const { cpf, name, role } = req.body;
  if(!cpf || !name || !role) return res.status(400).json({ error: 'cpf, name and role required' });
  const ncpf = normalizeCpf(cpf);
  if(ncpf.length !== 11) return res.status(400).json({ error: 'invalid cpf' });
  const db = loadDB();
  if(db.users.find(u => u.cpf === ncpf)) return res.status(409).json({ error: 'user already registered' });
  const user = { id: uuidv4(), cpf: ncpf, name, role, createdAt: new Date().toISOString() };
  db.users.push(user); saveDB(db); res.json(user);
});

app.post('/api/users/login', (req, res) => {
  const { cpf } = req.body;
  if(!cpf) return res.status(400).json({ error: 'cpf required' });
  const ncpf = normalizeCpf(cpf);
  const db = loadDB();
  const user = db.users.find(u => u.cpf === ncpf);
  if(!user) return res.status(404).json({ error: 'user not found' });
  res.json(user);
});

// Tickets create with files
app.post('/api/tickets', upload.array('photos', 3), (req, res) => {
  const { cpf, name, email, title, description } = req.body;
  if(!cpf || !email || !title) return res.status(400).json({ error: 'cpf, email and title required' });
  const db = loadDB();
  const id = `TCK-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(Math.random()*9000)+1000}`;
  const files = (req.files || []).map(f => `/uploads/tickets/${path.basename(f.path)}`);
  const ticket = { id, cpf: normalizeCpf(cpf), name: name||'', email, title, description: description||'', photos: files, status: 'Aberto', response: null, createdAt: new Date().toISOString() };
  db.tickets = db.tickets || []; db.tickets.unshift(ticket); saveDB(db);
  res.json(ticket);
});

app.get('/api/tickets', (req, res) => { const db = loadDB(); res.json(db.tickets || []); });

// admin responds -> send email
app.put('/api/tickets/:id/respond', (req, res) => {
  const { id } = req.params;
  const { responderCpf, responseText, newStatus } = req.body;
  const db = loadDB();
  const idx = (db.tickets||[]).findIndex(t => t.id === id);
  if(idx === -1) return res.status(404).json({ error: 'ticket not found' });
  db.tickets[idx].response = { responderCpf: normalizeCpf(responderCpf||''), text: responseText||'', respondedAt: new Date().toISOString() };
  if(newStatus) db.tickets[idx].status = newStatus;
  saveDB(db);

  const ticket = db.tickets[idx];
  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@inovatech.local',
    to: ticket.email,
    subject: `InovaTech — Atualização do Ticket ${ticket.id}`,
    text: `Olá ${ticket.name || 'usuário'},\n\nSeu ticket (${ticket.id}) foi atualizado.\nStatus: ${ticket.status}\nResposta: ${db.tickets[idx].response.text}\n\nAtenciosamente, InovaTech Achados e Perdidos.`,
    html: `<p>Olá ${ticket.name || 'usuário'},</p><p>Seu ticket (<strong>${ticket.id}</strong>) foi atualizado.</p><p><strong>Status:</strong> ${ticket.status}</p><p><strong>Resposta:</strong> ${db.tickets[idx].response.text}</p><p>Atenciosamente,<br/>InovaTech Achados e Perdidos</p>`
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if(err) console.error('mail error', err);
    else console.log('mail sent:', info && info.messageId ? info.messageId : info);
  });

  res.json(db.tickets[idx]);
});

// serve uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// items and records minimal
app.get('/api/items', (req, res) => { const db = loadDB(); res.json(db.items || []); });
app.post('/api/items', (req, res) => { const { title, description, status, createdByCpf, photo } = req.body; if(!title||!createdByCpf) return res.status(400).json({ error:'title and createdByCpf required' }); const db=loadDB(); const item={ id: uuidv4(), title, description:description||'', status:status||'stored', createdByCpf:normalizeCpf(createdByCpf), photo:photo||null, createdAt:new Date().toISOString() }; db.items=db.items||[]; db.items.unshift(item); saveDB(db); res.json(item); });

app.post('/api/records', (req, res) => { const { cpf, name, items } = req.body; if(!cpf||!name) return res.status(400).json({ error:'cpf and name required' }); const db=loadDB(); const record={ id: uuidv4(), cpf:normalizeCpf(cpf), name, items:items||[], createdAt:new Date().toISOString() }; db.records=db.records||[]; db.records.unshift(record); saveDB(db); res.json(record); });

app.delete('/api/clear', (req, res) => { const db=loadDB(); db.items=[]; db.tickets=[]; db.records=[]; saveDB(db); res.json({ok:true}); });
app.get('/api/export', (req, res) => { const db=loadDB(); res.setHeader('Content-Disposition','attachment; filename="db-export.json"'); res.json(db); });

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`InovaTech backend running on http://localhost:${PORT}`));
