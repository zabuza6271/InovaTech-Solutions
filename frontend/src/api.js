const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export async function registerUser(payload){ const res = await fetch(`${API_URL}/users/register`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)}); return res.json(); }
export async function loginCpf(cpf){ const res = await fetch(`${API_URL}/users/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ cpf })}); return res.json(); }

export async function getItems(){ const res = await fetch(`${API_URL}/items`); return res.json(); }
export async function addItem(item){ const res = await fetch(`${API_URL}/items`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(item)}); return res.json(); }

export async function createRecord(payload){ const res = await fetch(`${API_URL}/records`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)}); return res.json(); }
export async function getRecords(){ const res = await fetch(`${API_URL}/records`); return res.json(); }

export async function createTicketFormData(formData){ const res = await fetch(`${API_URL}/tickets`, { method:'POST', body: formData }); return res.json(); }
export async function getTickets(){ const res = await fetch(`${API_URL}/tickets`); return res.json(); }
export async function respondTicket(id, payload){ const res = await fetch(`${API_URL}/tickets/${id}/respond`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)}); return res.json(); }

export async function clearDB(){ const res = await fetch(`${API_URL}/clear`, { method:'DELETE'}); return res.json(); }
export async function exportDB(){ const res = await fetch(`${API_URL}/export`); const blob = await res.blob(); return blob; }
