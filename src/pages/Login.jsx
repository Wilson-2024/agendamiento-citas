import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

export default function Login() {
  const nav = useNavigate()
  const [role, setRole] = useState('agent')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    if (!user || !pass) { setError('Ingresa usuario y contraseña.'); return }
    setLoading(true)
    try {
      // For admin, use the fixed admin email format
      const email = role === 'admin'
        ? `${user}@siri.admin`
        : `${user}@siri.agent`

      const cred = await signInWithEmailAndPassword(auth, email, pass)
      const snap = await getDoc(doc(db, 'users', cred.user.uid))
      const data = snap.data()

      if (!data) { setError('Usuario no encontrado.'); return }
      if (data.role === 'admin') { nav('/admin'); return }
      if (data.role === 'agent') {
        if (data.status !== 'approved') {
          setError('Tu cuenta aún no ha sido aprobada por el Administrador.')
          await auth.signOut()
          return
        }
        // First login: redirect to set password page (handled in dashboard)
        nav('/agente')
        return
      }
      setError('Rol no reconocido.')
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
        setError('Usuario o contraseña incorrectos.')
      } else {
        setError('Error al ingresar. Intenta nuevamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen">
      <div className="topbar">
        <Link to="/" className="back-btn" title="Volver al inicio">←</Link>
        <span className="topbar-title">Acceso al Sistema</span>
        <span className="topbar-tag tag-agent">SIRI</span>
      </div>

      <div className="body">
        <div style={{textAlign:'center',padding:'1rem 0 .9rem'}}>
          <div style={{width:'56px',height:'56px',background:'var(--navy)',borderRadius:'13px',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto .7rem',fontFamily:'DM Serif Display',fontSize:'24px',color:'#f8e07a',border:'3px solid #2a4a80'}}>S</div>
        </div>

        {/* Role selector */}
        <div style={{display:'flex',border:'2px solid var(--border)',borderRadius:'10px',overflow:'hidden',marginBottom:'1.1rem'}}>
          <button
            onClick={() => setRole('agent')}
            style={{flex:1,padding:'.65rem',border:'none',background:role==='agent'?'var(--navy)':'#fff',color:role==='agent'?'#fff':'var(--muted)',fontFamily:'Sora',fontSize:'.88rem',fontWeight:'700',cursor:'pointer',borderRight:'2px solid var(--border)'}}>
            Agente
          </button>
          <button
            onClick={() => setRole('admin')}
            style={{flex:1,padding:'.65rem',border:'none',background:role==='admin'?'var(--navy)':'#fff',color:role==='admin'?'#fff':'var(--muted)',fontFamily:'Sora',fontSize:'.88rem',fontWeight:'700',cursor:'pointer'}}>
            Administrador
          </button>
        </div>

        {role === 'admin' && (
          <div className="alert-info" style={{marginBottom:'.9rem'}}>
            <p className="alert-text">
              <strong>Primer ingreso admin:</strong> usuario <code>admin.siri</code> · contraseña <code>Siri@2025#</code><br/>
              <span style={{fontSize:'.76rem',color:'var(--muted)'}}>Cámbiala en Configuración después del primer ingreso.</span>
            </p>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-card">
            <div className="field">
              <label htmlFor="login-user">Usuario</label>
              <input id="login-user" type="text" placeholder="nombre.apellido" value={user} onChange={e=>setUser(e.target.value)} autoComplete="username"/>
            </div>
            <div className="field">
              <label htmlFor="login-pass">Contraseña</label>
              <input id="login-pass" type="password" placeholder="••••••••" value={pass} onChange={e=>setPass(e.target.value)} autoComplete="current-password"/>
            </div>
          </div>
          {error && <div className="error-box">{error}</div>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div style={{textAlign:'center',marginTop:'1.1rem'}}>
          <Link to="/registro-agente" style={{color:'var(--accent)',fontFamily:'Sora',fontSize:'.9rem',fontWeight:'700'}}>
            Solicitar registro como agente
          </Link>
        </div>
      </div>
    </div>
  )
}
