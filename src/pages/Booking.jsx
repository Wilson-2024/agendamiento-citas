import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, getDocs, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const SLOT_NAMES = ['09:30 – 11:00','11:00 – 12:30','14:30 – 16:00','16:00 – 17:30']
const DAYS_SHORT = ['L','M','X','J','V','S','D']

export default function Booking() {
  const now = new Date()
  const [calYear, setCalYear] = useState(now.getFullYear())
  const [calMonth, setCalMonth] = useState(now.getMonth())
  const [selDate, setSelDate] = useState(null)
  const [selSlot, setSelSlot] = useState(null)
  const [selAgent, setSelAgent] = useState(null)
  const [agents, setAgents] = useState([])
  const [agentAvailability, setAgentAvailability] = useState({})
  const [step, setStep] = useState('form') // form | ticket | existing
  const [ticketData, setTicketData] = useState(null)
  const [existingCita, setExistingCita] = useState(null)
  const [cancelPhone, setCancelPhone] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [countdown, setCountdown] = useState('30:00')
  const [editExpired, setEditExpired] = useState(false)
  const timerRef = useRef(null)
  const bookingTimeRef = useRef(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingInv, setCheckingInv] = useState(false)

  // Form fields
  const [invNum, setInvNum] = useState('')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [reqType, setReqType] = useState('')
  const [fechaOficio, setFechaOficio] = useState('')

  // Load approved agents
  useEffect(() => {
    async function loadAgents() {
      const q = query(collection(db, 'users'), where('role','==','agent'), where('status','==','approved'))
      const snap = await getDocs(q)
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setAgents(list)
    }
    loadAgents()
  }, [])

  // Load agent availability when agent selected
  useEffect(() => {
    if (!selAgent) return
    async function loadAvail() {
      const snap = await getDocs(query(collection(db, 'availability'), where('agentId','==',selAgent.id)))
      const map = {}
      snap.docs.forEach(d => { map[d.data().dateKey] = d.data() })
      setAgentAvailability(map)
    }
    loadAvail()
  }, [selAgent])

  // Check existing cita by inv number
  async function checkExisting(inv) {
    if (!inv || inv.length < 4) return
    setCheckingInv(true)
    try {
      const q = query(collection(db, 'citas'), where('invNum','==',inv), where('status','==','pending'))
      const snap = await getDocs(q)
      if (!snap.empty) {
        const data = { id: snap.docs[0].id, ...snap.docs[0].data() }
        setExistingCita(data)
        setStep('existing')
      }
    } finally {
      setCheckingInv(false)
    }
  }

  async function handleCancelAndRebook() {
    setCancelError('')
    if (!cancelPhone) { setCancelError('Ingresa tu número de teléfono.'); return }
    if (cancelPhone !== existingCita.telefono) { setCancelError('El teléfono no coincide con el registrado.'); return }
    await updateDoc(doc(db, 'citas', existingCita.id), { status: 'cancelled', cancelledAt: serverTimestamp() })
    setExistingCita(null)
    setCancelPhone('')
    setStep('form')
    setInvNum('')
    alert('Cita cancelada. Ya puedes agendar una nueva.')
  }

  function isDateBlocked(d, y, m) {
    const key = `${y}-${m}-${d}`
    if (agentAvailability[key]) return agentAvailability[key].blocked === true
    return false
  }

  function getAvailableSlots(d, y, m) {
    const key = `${y}-${m}-${d}`
    const avail = agentAvailability[key]
    if (!avail || !avail.slots) return [true, true, true, true]
    return SLOT_NAMES.map((_, i) => avail.slots[i] !== false)
  }

  async function submitBooking() {
    setError('')
    if (!invNum) { setError('Ingresa el número de investigación.'); return }
    if (!nombre) { setError('Ingresa el nombre completo.'); return }
    if (!telefono) { setError('Ingresa un teléfono.'); return }
    if (!reqType) { setError('Selecciona el tipo de requerimiento.'); return }
    if (!fechaOficio) { setError('Selecciona la fecha del oficio.'); return }
    if (!selDate) { setError('Selecciona una fecha en el calendario.'); return }
    if (selSlot === null) { setError('Selecciona un horario.'); return }
    if (!selAgent) { setError('Selecciona un agente investigador.'); return }
    setLoading(true)
    try {
      const ticketNum = 'SIRI-' + Math.floor(10000 + Math.random() * 90000)
      const dateStr = `${selDate.d} ${MONTHS[selDate.m]} ${selDate.y}`
      const docRef = await addDoc(collection(db, 'citas'), {
        ticketNum, invNum, nombre, telefono, reqType, fechaOficio,
        agentId: selAgent.id, agentName: selAgent.displayName || selAgent.firstName + ' ' + selAgent.lastName,
        agentPhone: selAgent.phone || '',
        fecha: dateStr, dateKey: `${selDate.y}-${selDate.m}-${selDate.d}`,
        slot: SLOT_NAMES[selSlot], slotIndex: selSlot,
        status: 'pending', createdAt: serverTimestamp(),
      })
      const ticket = {
        id: docRef.id, ticketNum, invNum, nombre,
        agentName: selAgent.displayName || (selAgent.lastName1 + ', ' + selAgent.firstName1),
        agentPhone: selAgent.phone || '',
        fecha: dateStr, slot: SLOT_NAMES[selSlot],
      }
      setTicketData(ticket)
      bookingTimeRef.current = Date.now()
      setStep('ticket')
      startCountdown()
    } catch (err) {
      setError('Error al guardar la cita. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  function startCountdown() {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - bookingTimeRef.current) / 1000)
      const remaining = 1800 - elapsed
      if (remaining <= 0) {
        clearInterval(timerRef.current)
        setCountdown('00:00')
        setEditExpired(true)
        return
      }
      const m = Math.floor(remaining / 60)
      const s = remaining % 60
      setCountdown(`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`)
    }, 1000)
  }

  function handleEdit() {
    const elapsed = Math.floor((Date.now() - bookingTimeRef.current) / 1000)
    if (elapsed > 1800) { alert('El tiempo de edición (30 minutos) ha expirado.'); return }
    if (timerRef.current) clearInterval(timerRef.current)
    setStep('form')
  }

  // Calendar rendering
  function renderCalendar() {
    const first = new Date(calYear, calMonth, 1).getDay()
    const offset = (first + 6) % 7
    const days = new Date(calYear, calMonth + 1, 0).getDate()
    const today = new Date(); today.setHours(0,0,0,0)
    const cells = []
    for (let i = 0; i < offset; i++) cells.push(<div key={`e${i}`} className="cal-day empty"/>)
    for (let d = 1; d <= days; d++) {
      const dt = new Date(calYear, calMonth, d)
      const blocked = isDateBlocked(d, calYear, calMonth)
      const isPast = dt < today
      let cls = 'cal-day'
      if (isPast) cls += ' past'
      else if (blocked) cls += ' blocked'
      else cls += ' available'
      const isSelected = selDate && selDate.d === d && selDate.m === calMonth && selDate.y === calYear
      if (isSelected) cls += ' selected'
      cells.push(
        <div key={d} className={cls} onClick={() => {
          if (!isPast && !blocked) {
            setSelDate({d, y: calYear, m: calMonth})
            setSelSlot(null)
          }
        }}>{d}</div>
      )
    }
    return cells
  }

  const availableSlots = selDate ? getAvailableSlots(selDate.d, selDate.y, selDate.m) : []

  return (
    <div className="screen">
      <div className="topbar">
        <Link to="/" className="back-btn" title="Volver al inicio">←</Link>
        <span className="topbar-title">Solicitar Cita</span>
      </div>

      <div className="body">
        {/* EXISTING CITA WARNING */}
        {step === 'existing' && existingCita && (
          <div className="modal-overlay">
            <div className="modal-box">
              <div className="modal-title">Ya tienes una cita registrada</div>
              <div className="modal-info">
                <div className="modal-row"><span className="modal-label">Investigación</span><span className="modal-value">{existingCita.invNum}</span></div>
                <div className="modal-row"><span className="modal-label">Fecha</span><span className="modal-value">{existingCita.fecha}</span></div>
                <div className="modal-row"><span className="modal-label">Horario</span><span className="modal-value">{existingCita.slot}</span></div>
                <div className="modal-row"><span className="modal-label">Agente</span><span className="modal-value">{existingCita.agentName}</span></div>
                <div className="modal-row"><span className="modal-label">Celular agente</span><span className="modal-value">{existingCita.agentPhone}</span></div>
              </div>
              <div className="modal-warning">Para cancelar o reagendar debes confirmar tu teléfono registrado.</div>
              <div className="field">
                <label>Tu número de teléfono</label>
                <input type="tel" placeholder="+593 9X XXX XXXX" value={cancelPhone} onChange={e=>setCancelPhone(e.target.value)}/>
              </div>
              {cancelError && <div className="error-box">{cancelError}</div>}
              <button className="btn-red" onClick={handleCancelAndRebook}>Cancelar y reagendar</button>
              <button className="btn-outline" onClick={() => { setStep('form'); setInvNum(''); setExistingCita(null) }}>Volver</button>
            </div>
          </div>
        )}

        {/* BOOKING FORM */}
        {step === 'form' && (
          <>
            <p className="required-note">* Todos los campos son obligatorios</p>
            <div className="form-card">
              <div className="card-title">Datos de la solicitud</div>
              <div className="field">
                <label>Número de investigación *</label>
                <input type="text" placeholder="Ingresa el número exacto" value={invNum}
                  onChange={e => setInvNum(e.target.value)}
                  onBlur={e => checkExisting(e.target.value)}/>
                {checkingInv && <p className="hint">Verificando...</p>}
              </div>
              <div className="field">
                <label>Nombre completo *</label>
                <input type="text" placeholder="Apellidos y nombres" value={nombre} onChange={e=>setNombre(e.target.value)}/>
              </div>
              <div className="field">
                <label>Teléfono *</label>
                <input type="tel" placeholder="+593 9X XXX XXXX" value={telefono} onChange={e=>setTelefono(e.target.value)}/>
              </div>
              <div className="field">
                <label>Tipo de requerimiento *</label>
                <select value={reqType} onChange={e=>setReqType(e.target.value)}>
                  <option value="">— Seleccione —</option>
                  <option value="Versiones">Versiones</option>
                  <option value="Reconocimiento">Reconocimiento</option>
                  <option value="Otros">Otros</option>
                </select>
              </div>
              <div className="field">
                <label>Fecha de ingreso del oficio *</label>
                <input type="date" value={fechaOficio} onChange={e=>setFechaOficio(e.target.value)}/>
              </div>
            </div>

            {/* Agent selector */}
            <div className="form-card">
              <div className="card-title">Agente investigador *</div>
              {agents.length === 0 ? (
                <div className="empty-state"><div className="empty-text">Cargando agentes disponibles...</div></div>
              ) : agents.map(ag => (
                <div key={ag.id} className={`agent-item${selAgent?.id===ag.id?' selected':''}`} onClick={() => setSelAgent(ag)}>
                  <div className="agent-avatar">{(ag.lastName1||ag.displayName||'?').charAt(0)}{(ag.firstName1||'').charAt(0)}</div>
                  <div style={{flex:1}}>
                    <div className="agent-name">{ag.lastName1 ? `${ag.lastName1}, ${ag.firstName1}` : ag.displayName}</div>
                    <div className="agent-sub">{ag.phone}</div>
                  </div>
                  {selAgent?.id === ag.id && <div className="check-circle">✓</div>}
                </div>
              ))}
            </div>

            {/* Calendar */}
            <div className="calendar">
              <div className="card-title" style={{paddingBottom:'.45rem',borderBottom:'2px solid var(--border)',marginBottom:'.8rem'}}>Seleccionar fecha *</div>
              <div className="cal-header">
                <button className="cal-nav" onClick={() => { if(calMonth===0){setCalMonth(11);setCalYear(y=>y-1)}else setCalMonth(m=>m-1) }}>‹</button>
                <span className="cal-month">{MONTHS[calMonth]} {calYear}</span>
                <button className="cal-nav" onClick={() => { if(calMonth===11){setCalMonth(0);setCalYear(y=>y+1)}else setCalMonth(m=>m+1) }}>›</button>
              </div>
              <div className="cal-grid">{DAYS_SHORT.map(d=><div key={d} className="cal-dow">{d}</div>)}</div>
              <div className="cal-grid" style={{marginTop:'4px'}}>{renderCalendar()}</div>
              <div className="cal-legend">
                <div className="legend-item"><div className="legend-dot" style={{background:'var(--gbg)',borderColor:'#86efac'}}></div>Disponible</div>
                <div className="legend-item"><div className="legend-dot" style={{background:'var(--rbg)',borderColor:'#fca5a5'}}></div>Bloqueado</div>
              </div>
            </div>

            {/* Slots */}
            {selDate && (
              <div className="form-card">
                <div className="card-title" style={{paddingBottom:'.45rem',borderBottom:'2px solid var(--border)',marginBottom:'.7rem'}}>Horario disponible *</div>
                <div className="slots-grid">
                  {SLOT_NAMES.map((s,i) => (
                    <button key={i}
                      className={`slot-btn${selSlot===i?' selected':''}${!availableSlots[i]?' unavailable':''}`}
                      onClick={() => availableSlots[i] && setSelSlot(i)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && <div className="error-box">{error}</div>}
            <button className="btn-primary" onClick={submitBooking} disabled={loading}>
              {loading ? 'Guardando...' : 'Confirmar cita'}
            </button>
          </>
        )}

        {/* TICKET */}
        {step === 'ticket' && ticketData && (
          <>
            <div className="edit-timer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7c4a03" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span className="timer-text">Tiempo para editar:</span>
              <span className="timer-count">{countdown}</span>
            </div>
            <div className="ticket">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'1rem'}}>
                <div>
                  <div style={{fontSize:'.7rem',color:'#8090b0',letterSpacing:'1px',fontWeight:'700',marginBottom:'.2rem'}}>TICKET N°</div>
                  <div className="ticket-number">{ticketData.ticketNum}</div>
                </div>
                <div className="ticket-status-badge">PENDIENTE</div>
              </div>
              <hr className="ticket-divider"/>
              <div className="ticket-row"><span className="ticket-label">Investigación</span><span className="ticket-value">{ticketData.invNum}</span></div>
              <div className="ticket-row"><span className="ticket-label">Solicitante</span><span className="ticket-value">{ticketData.nombre}</span></div>
              <div className="ticket-row"><span className="ticket-label">Agente</span><span className="ticket-value">{ticketData.agentName}</span></div>
              <div className="ticket-row"><span className="ticket-label">Celular agente</span><span className="ticket-value">{ticketData.agentPhone}</span></div>
              <div className="ticket-row"><span className="ticket-label">Fecha</span><span className="ticket-value">{ticketData.fecha}</span></div>
              <div className="ticket-row"><span className="ticket-label">Horario</span><span className="ticket-value">{ticketData.slot}</span></div>
            </div>
            <button onClick={handleEdit} disabled={editExpired}
              style={{width:'100%',padding:'.8rem',background:'#fff',border:'3px solid var(--accent)',borderRadius:'10px',fontFamily:'Sora',fontSize:'.95rem',cursor:editExpired?'not-allowed':'pointer',color:editExpired?'var(--muted)':'var(--accent)',fontWeight:'700',marginBottom:'.65rem',opacity:editExpired?.4:1}}>
              {editExpired ? 'Tiempo de edición expirado' : 'Editar datos (dentro de los 30 min)'}
            </button>
            <Link to="/" className="btn-outline" style={{display:'block',textAlign:'center',textDecoration:'none'}}>Volver al inicio</Link>
          </>
        )}
      </div>
    </div>
  )
}
