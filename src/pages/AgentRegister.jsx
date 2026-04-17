import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

const SECURITY_QUESTIONS = [
  ['¿Cuál es el nombre de tu primera mascota?','¿En qué ciudad naciste?','¿Nombre de tu escuela primaria?'],
  ['¿Mejor amigo de infancia?','¿Película favorita?','¿Hospital donde naciste?'],
  ['¿Apellido de soltera de tu madre?','¿Libro favorito?','¿Cuál fue tu primer trabajo?'],
  ['¿Nombre de la calle donde creciste?','¿Tu equipo favorito?','¿Tu comida favorita?'],
]

export default function AgentRegister() {
  const nav = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Step 1 fields
  const [lastName1, setLastName1] = useState('')
  const [lastName2, setLastName2] = useState('')
  const [firstName1, setFirstName1] = useState('')
  const [firstName2, setFirstName2] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')

  // Step 2 fields
  const [secAnswers, setSecAnswers] = useState(['','','',''])
  const [secQuestions, setSecQuestions] = useState([0,0,0,0])

  function nextStep1() {
    setError('')
    if (!lastName1 || !firstName1 || !username || !email || !phone) {
      setError('Completa todos los campos obligatorios (*).'); return
    }
    setStep(2)
  }

  async function finishRegister() {
    setError('')
    const incomplete = secAnswers.some(a => !a.trim())
    if (incomplete) { setError('Responde todas las preguntas de seguridad.'); return }
    setLoading(true)
    try {
      // Create auth user with temporary password (agent will set their own on first login)
      const tempPass = Math.random().toString(36).slice(-10) + 'A1!'
      const cred = await createUserWithEmailAndPassword(auth, `${username}@siri.agent`, tempPass)
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        role: 'agent',
        status: 'pending', // admin must approve
        firstName1, firstName2, lastName1, lastName2,
        displayName: `${lastName1}, ${firstName1}`,
        username, email, phone,
        firstLogin: true, // flag to force password setup
        securityQuestions: secQuestions.map((qi, i) => ({
          question: SECURITY_QUESTIONS[i][qi],
          answer: secAnswers[i].trim().toLowerCase(),
        })),
        createdAt: serverTimestamp(),
      })
      // Sign out immediately — must wait for admin approval
      await auth.signOut()
      setStep(3)
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Ese nombre de usuario ya está registrado.')
      } else {
        setError('Error al enviar la solicitud. Intenta nuevamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen">
      <div className="topbar">
        <Link to="/login" className="back-btn" title="Volver al acceso">←</Link>
        <span className="topbar-title">Registro de Agente</span>
      </div>

      <div className="body">
        {/* Steps indicator */}
        <div className="steps-row">
          <div className={`step-dot ${step>1?'done':step===1?'active':'todo'}`}>{step>1?'✓':'1'}</div>
          <div className={`step-line ${step>1?'done':''}`}/>
          <div className={`step-dot ${step>2?'done':step===2?'active':'todo'}`}>{step>2?'✓':'2'}</div>
          <div className={`step-line ${step>2?'done':''}`}/>
          <div className={`step-dot ${step===3?'active':'todo'}`}>3</div>
        </div>

        {/* STEP 1: Personal data */}
        {step === 1 && (
          <>
            <div className="form-card">
              <div className="card-title">Datos personales</div>
              <p className="required-note">* Campos obligatorios</p>
              <div className="field"><label>Primer apellido *</label><input type="text" placeholder="Obligatorio" value={lastName1} onChange={e=>setLastName1(e.target.value)}/></div>
              <div className="field"><label>Segundo apellido</label><input type="text" placeholder="Opcional" value={lastName2} onChange={e=>setLastName2(e.target.value)}/></div>
              <div className="field"><label>Primer nombre *</label><input type="text" placeholder="Obligatorio" value={firstName1} onChange={e=>setFirstName1(e.target.value)}/></div>
              <div className="field"><label>Segundo nombre</label><input type="text" placeholder="Opcional" value={firstName2} onChange={e=>setFirstName2(e.target.value)}/></div>
              <div className="field"><label>Usuario deseado *</label><input type="text" placeholder="nombre.apellido" value={username} onChange={e=>setUsername(e.target.value.toLowerCase().replace(/\s/g,''))}/></div>
              <div className="field"><label>Correo institucional *</label><input type="email" placeholder="usuario@fiscalia.gob.ec" value={email} onChange={e=>setEmail(e.target.value)}/></div>
              <div className="field"><label>Número de celular *</label><input type="tel" placeholder="+593 9X XXX XXXX" value={phone} onChange={e=>setPhone(e.target.value)}/></div>
            </div>
            <div className="alert-info">
              <p className="alert-text">Tu solicitud será revisada por el Administrador. Recibirás acceso únicamente tras su aprobación.</p>
            </div>
            {error && <div className="error-box">{error}</div>}
            <button className="btn-primary" onClick={nextStep1}>Siguiente →</button>
          </>
        )}

        {/* STEP 2: Security questions */}
        {step === 2 && (
          <>
            <div className="alert-warn">
              <p className="alert-text">Configura tus 4 preguntas de seguridad. Se usarán para verificar tu identidad en caso de recuperación de cuenta.</p>
            </div>
            {[0,1,2,3].map(i => (
              <div key={i} className="sec-q">
                <div className="sec-q-num">Pregunta {i+1}</div>
                <select value={secQuestions[i]} onChange={e=>{const a=[...secQuestions];a[i]=Number(e.target.value);setSecQuestions(a)}}>
                  {SECURITY_QUESTIONS[i].map((q,qi)=><option key={qi} value={qi}>{q}</option>)}
                </select>
                <input type="text" placeholder="Tu respuesta" value={secAnswers[i]} onChange={e=>{const a=[...secAnswers];a[i]=e.target.value;setSecAnswers(a)}}/>
              </div>
            ))}
            {error && <div className="error-box">{error}</div>}
            <div style={{display:'flex',gap:'.65rem',marginTop:'.5rem'}}>
              <button className="btn-outline" style={{flex:1,marginTop:0}} onClick={()=>setStep(1)}>← Atrás</button>
              <button className="btn-primary" style={{flex:2,marginTop:0}} disabled={loading} onClick={finishRegister}>
                {loading ? 'Enviando...' : 'Finalizar →'}
              </button>
            </div>
          </>
        )}

        {/* STEP 3: Confirmation */}
        {step === 3 && (
          <>
            <div style={{textAlign:'center',padding:'2rem 1rem'}}>
              <div style={{width:'68px',height:'68px',background:'var(--gbg)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 1rem',fontSize:'1.9rem',border:'3px solid var(--green)'}}>✓</div>
              <p style={{fontWeight:'700',fontSize:'1.05rem',marginBottom:'.6rem'}}>Solicitud enviada correctamente</p>
              <p style={{fontSize:'.88rem',color:'var(--muted)',lineHeight:'1.6'}}>El Administrador revisará tu solicitud. Una vez aprobado podrás ingresar al sistema y configurar tu contraseña.</p>
            </div>
            <button className="btn-green" onClick={() => nav('/')}>Volver al inicio</button>
          </>
        )}
      </div>
    </div>
  )
}
