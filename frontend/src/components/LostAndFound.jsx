import React, { useEffect, useState } from 'react';
import * as api from '../api';
import toast from 'react-hot-toast';

const ADMIN_CPF = '00000000000';

function normalizeCpf(cpf){ return (cpf||'').replace(/\D/g,''); }
function previewFiles(files){ return files.map(f=>URL.createObjectURL(f)); }

export default function LostAndFound(){
  const [user, setUser] = useState(null);
  const [cpf, setCpf] = useState('');
  const [name, setName] = useState('');
  const [roleRegister, setRoleRegister] = useState('visitor');
  const [items, setItems] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [theme, setTheme] = useState(localStorage.getItem('theme')||'light');

  // ticket/form
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [photoFiles, setPhotoFiles] = useState([]);

  useEffect(()=>{ fetchAll(); document.documentElement.setAttribute('data-theme', theme); localStorage.setItem('theme', theme); }, [theme]);

  async function fetchAll(){ try{ const [it, tk, rc] = await Promise.all([api.getItems(), api.getTickets(), api.getRecords()]); setItems(it||[]); setTickets(tk||[]); setRecords(rc||[]); } catch(e){ console.error(e); } }

  async function handleLogin(e){
    e.preventDefault();
    const ncpf = normalizeCpf(cpf);
    if(ncpf.length !== 11){ toast.error('CPF inválido'); return; }
    try{ const res = await api.loginCpf(ncpf); if(res.error) return toast.error(res.error); setUser(res); toast.success('Login realizado'); } catch(e){ toast.error('Erro ao logar'); }
  }

  async function handleRegister(e){
    e.preventDefault();
    const ncpf = normalizeCpf(cpf);
    if(ncpf.length !== 11){ toast.error('CPF inválido'); return; }
    if(!name.trim()) return toast.error('Nome obrigatório');
    try{ const res = await api.registerUser({ cpf: ncpf, name, role: roleRegister }); if(res.error) return toast.error(res.error); toast.success('Registrado com sucesso'); } catch(e){ toast.error('Erro ao registrar'); }
  }

  async function createTicket(e){
    e.preventDefault();
    if(!cpf || !name) return toast.error('Faça registro antes de abrir ticket');
    if(!title.trim()) return toast.error('Título obrigatório');
    const form = new FormData();
    form.append('cpf', normalizeCpf(cpf));
    form.append('name', name);
    form.append('email', `${normalizeCpf(cpf)}@no-reply.local`);
    form.append('title', title.trim());
    form.append('description', desc.trim());
    for(let i=0;i<Math.min(photoFiles.length,3);i++) form.append('photos', photoFiles[i]);
    try{
      const ticket = await api.createTicketFormData(form);
      setTickets(prev=>[ticket,...prev]);
      setTitle(''); setDesc(''); setPhotoFiles([]);
      toast.success('Ticket criado. O administrador irá responder.');
    } catch(e){ toast.error('Erro ao criar ticket'); console.error(e); }
  }

  async function respondTicket(ticketId){
    if(!user || user.role !== 'admin') return toast.error('Apenas admin pode responder tickets');
    const responseText = prompt('Resposta (será enviada por e-mail):');
    if(responseText === null) return;
    try{
      const updated = await api.respondTicket(ticketId, { responderCpf: normalizeCpf(user.cpf), responseText, newStatus: 'Item localizado' });
      setTickets(prev=>prev.map(t=> t.id===updated.id ? updated : t));
      toast.success('Resposta enviada com sucesso');
    } catch(e){ toast.error('Erro ao responder'); }
  }

  const visibleTickets = tickets.filter(t => { if(!user) return false; if(user.role==='admin') return true; return t.cpf === normalizeCpf(user.cpf); });

  return (
    <div className="card rounded-2xl shadow p-6">
      <header className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-xl font-bold">InovaTech</div>
          <div className="text-sm text-muted">Sistema de Achados e Perdidos</div>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1 rounded bg-gray-100" onClick={()=>{ setTheme(theme==='light'?'dark':'light'); }}>{theme==='light'?'🌙':'☀️'}</button>
          {user && <div className="text-sm">Olá, {user.name} ({user.role})</div>}
          <button className="px-3 py-1 rounded bg-gray-100" onClick={()=>{ setUser(null); setCpf(''); setName(''); toast('Desconectado'); }}>Sair</button>
        </div>
      </header>

      {!user ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form className="p-4 border rounded" onSubmit={handleLogin}>
            <h2 className="font-semibold mb-2">Login por CPF</h2>
            <input className="w-full mb-2 border rounded px-2 py-1" placeholder="CPF" value={cpf} onChange={e=>setCpf(e.target.value)} />
            <button className="px-3 py-1 rounded bg-indigo-600 text-white">Entrar</button>
          </form>
          <form className="p-4 border rounded" onSubmit={handleRegister}>
            <h2 className="font-semibold mb-2">Registrar (portaria)</h2>
            <input className="w-full mb-2 border rounded px-2 py-1" placeholder="CPF" value={cpf} onChange={e=>setCpf(e.target.value)} />
            <input className="w-full mb-2 border rounded px-2 py-1" placeholder="Nome completo" value={name} onChange={e=>setName(e.target.value)} />
            <label className="text-sm">Tipo</label>
            <select className="w-full mb-2 border rounded px-2 py-1" value={roleRegister} onChange={e=>setRoleRegister(e.target.value)}>
              <option value="visitor">Visitante</option>
              <option value="employee">Funcionário</option>
            </select>
            <button className="px-3 py-1 rounded bg-green-600 text-white">Registrar</button>
          </form>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm text-gray-600">Conectado como</div>
              <div className="font-medium">{user.name} ({user.role})</div>
            </div>
            <div className="w-1/3">
              <input className="w-full border rounded px-2 py-1" placeholder="Pesquisar por título, descrição ou id" value={filter} onChange={e=>setFilter(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              {(user.role==='employee' || user.role==='admin') && (
                <div className="p-4 border rounded">
                  <h3 className="font-semibold mb-2">Adicionar item encontrado</h3>
                  <p className="text-sm">Funcionários podem registrar itens encontrados na sala.</p>
                  {/* simple add form omitted for brevity in prototype */}
                </div>
              )}

              <div>
                <h3 className="font-semibold mb-2">Criar ticket (caso tenha perdido algo)</h3>
                <form onSubmit={createTicket} className="p-4 border rounded">
                  <input className="w-full mb-2 border rounded px-2 py-1" placeholder="Título do ticket (ex: perdi um celular)" value={title} onChange={e=>setTitle(e.target.value)} />
                  <textarea className="w-full mb-2 border rounded px-2 py-1" placeholder="Descrição detalhada" value={desc} onChange={e=>setDesc(e.target.value)} />
                  <div className="mb-2">
                    <label className="block text-sm mb-1">Fotos (até 3)</label>
                    <input type="file" accept="image/*" onChange={e=>setPhotoFiles(Array.from(e.target.files))} multiple />
                    <div className="mt-2 flex gap-2">
                      {previewFiles(photoFiles).map((p,i)=>(<img key={i} src={p} className="w-20 h-20 object-cover rounded" alt="preview" />))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-3 py-1 rounded bg-blue-600 text-white">Abrir ticket</button>
                  </div>
                </form>
              </div>
            </div>

            <aside className="p-4 border rounded">
              <h4 className="font-semibold mb-2">Painel rápido</h4>
              {user.role==='admin' ? (
                <div className="space-y-2">
                  <div>Total tickets: <strong>{tickets.length}</strong></div>
                  <div className="flex gap-2">
                    <button onClick={async ()=>{ const blob = await api.exportDB(); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='db-export.json'; a.click(); URL.revokeObjectURL(url); }} className="px-2 py-1 rounded bg-blue-600 text-white">Exportar JSON</button>
                    <button onClick={async ()=>{ if(!confirm('Confirma limpar DB?')) return; await api.clearDB(); setItems([]); setTickets([]); setRecords([]); toast.success('DB limpo'); }} className="px-2 py-1 rounded bg-red-500 text-white">Limpar DB</button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-sm">CPF: <strong>{user.cpf}</strong></div>
                  <div className="mt-3 text-sm">Total tickets: <strong>{tickets.filter(t=>t.cpf===user.cpf).length}</strong></div>
                </div>
              )}
              <div className="mt-4">
                <h5 className="font-semibold mb-2">Meus tickets</h5>
                {visibleTickets.length===0 && <div className="text-sm text-gray-500">Nenhum ticket.</div>}
                <div className="space-y-2">
                  {visibleTickets.map(t => (
                    <div key={t.id} className="border rounded p-2">
                      <div className="font-semibold">{t.title}</div>
                      <div className="text-xs text-gray-500">Status: {t.status}</div>
                      {t.response && <div className="mt-1 text-sm text-green-700">Resposta: {t.response.text}</div>}
                      {user.role==='admin' && <div className="mt-2"><button className="px-2 py-1 rounded bg-yellow-400" onClick={()=>respondTicket(t.id)}>Responder</button></div>}
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  )
}
