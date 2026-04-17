import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { signOut, updatePassword, updateEmail } from 'firebase/auth'
import { collection, query, where, getDocs, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { useAuth } from '../hooks/useAuth'

export default function AdminPanel() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState('requests')
  const [requests, setRequests] = useState([])
  const [agents, setAgents] = useState([])
  const [citas, setCitas] = useState([])
  const [citaFilter, setCitaFilter] = useState('')
  const [loading, setLoading] = useState(false)
  // Config
  const [newUser, setNewUser] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [cfgError, setCfgError] = useState('')
  const [cfgOk, setCfgOk] = useState('')

  useEffect(() => {
    loadRequests()
    loadAgents()
    loadCitas()
  }, [])

  async function loadRequests() {
    const q = query(collection(db, 'users'), where('role','==','agent'), where('status','==','pending'))
    const snap = await getDocs(q)
    setRequests(snap.docs.map(d => ({id:d.id,...d.data()})))
  }

  async function loadAgents() {
    const q = query(collection(db, 'users'), where('role','==','agent'), where('status','==','approved'))
    const snap = await getDocs(q)
    setAgents(snap.docs.map(d => ({id:d.id,...d.data()})))
  }

  async function loadCitas() {
    const snap = await getDocs(collection(db, 'citas'))
    setCitas(snap.docs.map(d => ({id:d.id,...d.data()})))
  }

  async function approveAgent(id) {
    await updateDoc(doc(db, 'users', id), { status: 'approved', approvedAt: serverTimestamp() })
    setRequests(prev => prev.filter(r => r.id !== id))
    loadAgents()
  }

  async function rejectAgent(id) {
    await updateDoc(doc(db, 'users', id), { status: 'rejected', rejectedAt: serverTimestamp() })
    setRequests(prev => prev.filter(r => r.id !== id))
  }

  async function deactivateAgent(id) {
    if (!confirm('¿Desactivar este agente? No podrá ingresar al sistema.')) return
    await updateDoc(doc(db, 'users', id), { status: 'inactive' })
    loadAgents()
  }

  async function saveCredentials() {
    setCfgError(''); setCfgOk('')
    if (!newUser && !newPw) { setCfgError('Ingresa el nuevo usuario o contraseña.'); return }
    if (newPw && newPw.length < 12) { setCfgError('La contraseña debe tener al menos 12 caracteres.'); return }
    if (newPw && newPw !== newPw2) { setCfgError('Las contraseñas no coinciden.'); return }
    setLoading(true)
    try {
      if (newPw) await updatePassword(user, newPw)
      if (newUser) await updateEmail(user, `${newUser}@siri.admin`)
      setCfgOk('¡Credenciales actualizadas correctamente!')
      setNewUser(''); setNewPw(''); setNewPw2('')
    } catch { setCfgError('Error al guardar. Puede que necesites volver a iniciar sesión.') }
    finally { setLoading(false) }
  }

  async function handleLogout() {
    await signOut(auth)
    nav('/login')
  }

  const filteredCitas = citas.filter(c =>
    c.invNum?.toLowerCase().includes(citaFilter.toLowerCase()) ||
    c.nombre?.toLowerCase().includes(citaFilter.toLowerCase())
  )

  return (
    <div className="screen">
      <div className="topbar">
        <button className="back-btn" onClick={handleLogout} title="Cerrar sesión">←</button>
        <span className="topbar-title">Panel Administrador</span>
        <span className="topbar-tag tag-admin">ADMIN</span>
      </div>

      <div className="body">
        <div className="dash-tabs">
          {['requests','agents','citas','config'].map((t,i) => (
            <button key={t} className={`dash-tab${tab===t?' active':''}`} onClick={()=>setTab(t)}>
              {['Solicitudes','Agentes','Citas','Config'][i]}
            </button>
          ))}
        </div>

        {/* AGENT REQUESTS */}
        {tab === 'requests' && (
          <>
            <p className="hint" style={{marginBottom:'.75rem',fontWeight:'600'}}>Solicitudes de registro pendientes de aprobación:</p>
            {requests.length === 0 ? (
              <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-text">No hay solicitudes pendientes</div></div>
            ) : requests.map(r => (
              <div key={r.id} className="req-card">
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'.35rem'}}>
                  <span className="req-name">{r.lastName1}, {r.firstName1}</span>
                  <span className="status-pill pill-pending">Pendiente</span>
                </div>
                <div className="req-meta">
                  {r.username} · {r.email} · {r.phone}
                </div>
                <div className="cita-actions">
                  <button className="btn-sm-green" onClick={() => approveAgent(r.id)}>✓ Aprobar</button>
                  <button className="btn-sm-red" onClick={() => rejectAgent(r.id)}>✗ Rechazar</button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* AGENTS LIST */}
        {tab === 'agents' && (
          <>
            <p className="hint" style={{marginBottom:'.75rem',fontWeight:'600'}}>Agentes activos en el sistema:</p>
            {agents.length === 0 ? (
              <div className="empty-state"><div className="empty-icon">👤</div><div className="empty-text">No hay agentes activos aún</div></div>
            ) : agents.map(a => (
              <div key={a.id} className="cita-card">
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'.4rem'}}>
                  <span className="cita-inv">{a.lastName1}, {a.firstName1}</span>
                  <span className="status-pill pill-done">Activo</span>
                </div>
                <div className="cita-meta"><span>📧 {a.email}</span><span>📱 {a.phone}</span></div>
                <div className="cita-actions">
                  <button className="btn-sm-red" onClick={() => deactivateAgent(a.id)}>Desactivar</button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ALL CITAS */}
        {tab === 'citas' && (
          <>
            <div className="filter-row">
              <input type="text" placeholder="Buscar por N° investigación o nombre..." value={citaFilter} onChange={e=>setCitaFilter(e.target.value)}/>
            </div>
            {filteredCitas.length === 0 ? (
              <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-text">No hay citas registradas aún</div></div>
            ) : filteredCitas.map(c => {
              const pillMap = {pending:['Pendiente','pill-pending'],done:['Atendida','pill-done'],cancelled:['Cancelada','pill-cancelled']}
              const [lbl,cls] = pillMap[c.status]||['—','pill-pending']
              return (
                <div key={c.id} className="cita-card">
                  <div className="cita-top"><span className="cita-inv">{c.invNum}</span><span className={`status-pill ${cls}`}>{lbl}</span></div>
                  <div className="cita-meta"><span>👤 {c.nombre}</span><span>🕐 {c.slot}</span></div>
                  <div className="cita-meta"><span>📅 {c.fecha}</span><span>📋 {c.reqType}</span></div>
                  <div style={{fontSize:'.8rem',color:'var(--muted)',fontWeight:'600'}}>Agente: {c.agentName}</div>
                </div>
              )
            })}
          </>
        )}

        {/* CONFIG */}
        {tab === 'config' && (
          <div className="form-card">
            <div className="card-title">Cambiar credenciales de administrador</div>
            <div className="alert-warn" style={{marginBottom:'.9rem'}}>
              <p className="alert-text">Cambia tu usuario y contraseña. Usa una contraseña segura de al menos 12 caracteres con mayúsculas, números y símbolos.</p>
            </div>
            <div className="field">
              <label>Usuario actual</label>
              <input type="text" value="admin.siri" readOnly/>
            </div>
            <div className="field">
              <label>Nuevo usuario</label>
              <input type="text" placeholder="nuevo.usuario" value={newUser} onChange={e=>setNewUser(e.target.value)}/>
            </div>
            <div className="field">
              <label>Nueva contraseña</label>
              <input type="password" placeholder="Mín. 12 caracteres" value={newPw} onChange={e=>setNewPw(e.target.value)}/>
            </div>
            <div className="field">
              <label>Confirmar contraseña</label>
              <input type="password" placeholder="Repite la contraseña" value={newPw2} onChange={e=>setNewPw2(e.target.value)}/>
            </div>
            {cfgError && <div className="error-box">{cfgError}</div>}
            {cfgOk && <div className="success-box">{cfgOk}</div>}
            <button className="btn-primary" disabled={loading} onClick={saveCredentials}>
              {loading ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
