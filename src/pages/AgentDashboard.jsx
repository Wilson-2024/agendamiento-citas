import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signOut, updatePassword } from 'firebase/auth'
import { collection, query, where, getDocs, updateDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { useAuth } from '../hooks/useAuth'

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const SLOT_NAMES = ['09:30–11:00','11:00–12:30','14:30–16:00','16:00–17:30']
const DAYS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']

export default function AgentDashboard() {
  const { user, userData } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState('pending')
  const [citas, setCitas] = useState([])
  const [filter, setFilter] = useState('')
  const [availability, setAvailability] = useState({})
  const [loadingCitas, setLoadingCitas] = useState(true)
  // First login password setup
  const [showPwSetup, setShowPwSetup] = useState(false)
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [pwError, setPwError] = useState('')
  const [pwLoading, setPwLoading] = useState(false)

  useEffect(() => {
    if (userData?.firstLogin) setShowPwSetup(true)
  }, [userData])

  useEffect(() => {
    if (!user) return
    loadCitas()
    loadAvailability()
  }, [user])

  async function loadCitas() {
    setLoadingCitas(true)
    const q = query(collection(db, 'citas'), where('agentId','==',user.uid))
    const snap = await getDocs(q)
    setCitas(snap.docs.map(d => ({id:d.id,...d.data()})))
    setLoadingCitas(false)
  }

  async function loadAvailability() {
    const q = query(collection(db, 'availability'), where('agentId','==',user.uid))
    const snap = await getDocs(q)
    const map = {}
    snap.docs.forEach(d => { map[d.data().dateKey] = { id: d.id, ...d.data() } })
    setAvailability(map)
  }

  async function saveAvailability(dateKey, data) {
    const existing = availability[dateKey]
    if (existing?.id) {
      await updateDoc(doc(db, 'availability', existing.id), data)
    } else {
      await setDoc(doc(db, 'availability'), { agentId: user.uid, dateKey, ...data, updatedAt: serverTimestamp() })
    }
    setAvailability(prev => ({ ...prev, [dateKey]: { ...prev[dateKey], ...data } }))
  }

  function toggleDay(dateKey) {
    const current = availability[dateKey]
    const newBlocked = !(current?.blocked)
    saveAvailability(dateKey, { blocked: newBlocked, slots: current?.slots || {0:true,1:true,2:true,3:true} })
  }

  function toggleSlot(dateKey, slotIndex) {
    const current = availability[dateKey]
    const slots = current?.slots || {0:true,1:true,2:true,3:true}
    const newSlots = { ...slots, [slotIndex]: !slots[slotIndex] }
    saveAvailability(dateKey, { blocked: current?.blocked || false, slots: newSlots })
  }

  async function updateCitaStatus(id, status) {
    await updateDoc(doc(db, 'citas', id), { status, updatedAt: serverTimestamp() })
    setCitas(prev => prev.map(c => c.id === id ? {...c, status} : c))
  }

  async function setupPassword() {
    setPwError('')
    if (newPw.length < 8) { setPwError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (newPw !== newPw2) { setPwError('Las contraseñas no coinciden.'); return }
    setPwLoading(true)
    try {
      await updatePassword(user, newPw)
      await updateDoc(doc(db, 'users', user.uid), { firstLogin: false })
      setShowPwSetup(false)
    } catch { setPwError('Error al guardar la contraseña. Intenta nuevamente.') }
    finally { setPwLoading(false) }
  }

  async function handleLogout() {
    await signOut(auth)
    nav('/login')
  }

  const pending = citas.filter(c => c.status === 'pending' && (c.invNum?.toLowerCase().includes(filter.toLowerCase()) || c.nombre?.toLowerCase().includes(filter.toLowerCase())))
  const history = citas.filter(c => c.status !== 'pending' && (c.invNum?.toLowerCase().includes(filter.toLowerCase()) || c.nombre?.toLowerCase().includes(filter.toLowerCase())))

  // Generate next 7 weeks of days for schedule management
  function getNextDays() {
    const days = []
    const today = new Date(); today.setHours(0,0,0,0)
    for (let i = 0; i < 56; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      days.push({ date: d, key, dayName: DAYS[(d.getDay()+6)%7], label: `${d.getDate()} ${MONTHS[d.getMonth()]}` })
    }
    return days
  }

  const agentName = userData ? (userData.lastName1 ? `${userData.lastName1}, ${userData.firstName1}` : userData.displayName) : ''

  return (
    <div className="screen">
      {/* First login password setup */}
      {showPwSetup && (
        <div style={{position:'fixed',inset:0,background:'rgba(10,22,40,.85)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:'1.5rem'}}>
          <div style={{background:'#fff',borderRadius:'16px',border:'3px solid var(--accent)',padding:'1.75rem',width:'100%',maxWidth:'380px'}}>
            <div style={{fontWeight:'700',fontSize:'1.05rem',marginBottom:'.6rem',color:'var(--navy)'}}>Bienvenido — Configura tu contraseña</div>
            <p style={{fontSize:'.85rem',color:'var(--muted)',marginBottom:'1rem',lineHeight:'1.6'}}>Es tu primer ingreso. Crea una contraseña segura para acceder al sistema.</p>
            <div className="field"><label>Nueva contraseña (mín. 8 caracteres)</label><input type="password" value={newPw} onChange={e=>setNewPw(e.target.value)} placeholder="••••••••"/></div>
            <div className="field"><label>Confirmar contraseña</label><input type="password" value={newPw2} onChange={e=>setNewPw2(e.target.value)} placeholder="••••••••"/></div>
            {pwError && <div className="error-box">{pwError}</div>}
            <button className="btn-primary" disabled={pwLoading} onClick={setupPassword}>{pwLoading?'Guardando...':'Guardar contraseña'}</button>
          </div>
        </div>
      )}

      <div className="topbar">
        <button className="back-btn" onClick={handleLogout} title="Cerrar sesión">←</button>
        <span className="topbar-title">{agentName || 'Panel del Agente'}</span>
        <span className="topbar-tag tag-agent">AGENTE</span>
      </div>

      <div className="body">
        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card"><div className="stat-number" style={{color:'var(--amber)'}}>{citas.filter(c=>c.status==='pending').length}</div><div className="stat-label">Pendientes</div></div>
          <div className="stat-card"><div className="stat-number" style={{color:'var(--green)'}}>{citas.filter(c=>c.status==='done').length}</div><div className="stat-label">Atendidas</div></div>
          <div className="stat-card"><div className="stat-number" style={{color:'var(--red)'}}>{citas.filter(c=>c.status==='cancelled').length}</div><div className="stat-label">Canceladas</div></div>
        </div>

        <div className="dash-tabs">
          {['pending','history','schedule'].map((t,i) => (
            <button key={t} className={`dash-tab${tab===t?' active':''}`} onClick={()=>setTab(t)}>
              {['Pendientes','Historial','Mis Horarios'][i]}
            </button>
          ))}
        </div>

        <div className="filter-row">
          <input type="text" placeholder="Buscar por N° investigación o nombre..." value={filter} onChange={e=>setFilter(e.target.value)}/>
        </div>

        {/* PENDING */}
        {tab === 'pending' && (
          loadingCitas ? <div className="loading">Cargando citas...</div> :
          pending.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-text">No hay citas pendientes</div></div>
          ) : pending.map(c => (
            <div key={c.id} className="cita-card">
              <div className="cita-top"><span className="cita-inv">{c.invNum}</span><span className="status-pill pill-pending">Pendiente</span></div>
              <div className="cita-meta"><span>👤 {c.nombre}</span><span>🕐 {c.slot}</span></div>
              <div className="cita-meta"><span>📅 {c.fecha}</span><span>📋 {c.reqType}</span></div>
              <div className="cita-actions">
                <button className="btn-sm-green" onClick={() => updateCitaStatus(c.id,'done')}>✓ Atendida</button>
                <button className="btn-sm-red" onClick={() => updateCitaStatus(c.id,'cancelled')}>✗ Cancelar</button>
              </div>
            </div>
          ))
        )}

        {/* HISTORY */}
        {tab === 'history' && (
          history.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-text">Sin historial de citas</div></div>
          ) : history.map(c => {
            const pill = c.status==='done'?'pill-done':'pill-cancelled'
            const label = c.status==='done'?'Atendida':'Cancelada'
            return (
              <div key={c.id} className="cita-card">
                <div className="cita-top"><span className="cita-inv">{c.invNum}</span><span className={`status-pill ${pill}`}>{label}</span></div>
                <div className="cita-meta"><span>👤 {c.nombre}</span><span>🕐 {c.slot}</span></div>
                <div className="cita-meta"><span>📅 {c.fecha}</span><span>📋 {c.reqType}</span></div>
              </div>
            )
          })
        )}

        {/* SCHEDULE MANAGER */}
        {tab === 'schedule' && (
          <>
            <div className="alert-info" style={{marginBottom:'.9rem'}}>
              <p className="alert-text">Toca un día para habilitarlo o bloquearlo. Dentro de cada día habilitado puedes activar o desactivar cada turno individualmente. Por defecto todos los días y turnos están disponibles.</p>
            </div>
            {getNextDays().map(({ date, key, dayName, label }) => {
              const avail = availability[key]
              const isBlocked = avail?.blocked === true
              const slots = avail?.slots || {0:true,1:true,2:true,3:true}
              return (
                <div key={key} className="turn-day">
                  <div className="turn-day-header" onClick={() => toggleDay(key)}>
                    <div>
                      <span className="turn-day-name">{dayName}</span>
                      <span style={{fontSize:'.78rem',color:'var(--muted)',marginLeft:'.5rem'}}>{label}</span>
                    </div>
                    <span className={`turn-badge ${isBlocked?'off':'on'}`}>{isBlocked?'Bloqueado':'Habilitado'}</span>
                  </div>
                  {!isBlocked && (
                    <div className="turn-slots">
                      {SLOT_NAMES.map((s,i) => (
                        <button key={i}
                          className={`turn-slot-btn ${slots[i]!==false?'on':'off'}`}
                          onClick={() => toggleSlot(key,i)}>
                          {s}<br/>
                          <span style={{fontSize:'.68rem'}}>{slots[i]!==false?'Disponible':'No disponible'}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}
