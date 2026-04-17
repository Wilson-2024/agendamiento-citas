import { useNavigate } from 'react-router-dom'

export default function Home() {
  const nav = useNavigate()
  return (
    <div className="screen">
      <div className="home-bg">
        <div className="home-header">
          <div className="home-logo">S</div>
          <div className="home-brand">
            <span>Ministerio Público</span>
            <strong>SIRI</strong>
          </div>
        </div>

        <div className="home-hero">
          {/* Detective SVG illustration */}
          <svg viewBox="0 0 190 190" width="170" height="170" style={{marginBottom:'1.1rem'}} aria-hidden="true">
            <circle cx="95" cy="108" r="66" fill="#1a3a6e" opacity=".3"/>
            <ellipse cx="95" cy="148" rx="36" ry="24" fill="#1e3a6e"/>
            <rect x="59" y="122" width="72" height="42" rx="10" fill="#1e3a6e"/>
            <polygon points="78,122 95,142 78,150" fill="#152e5a"/>
            <polygon points="112,122 95,142 112,150" fill="#152e5a"/>
            <polygon points="90,124 95,135 100,124" fill="#a07a20"/>
            <rect x="89" y="94" width="12" height="13" rx="4" fill="#d4a574"/>
            <ellipse cx="95" cy="84" rx="22" ry="24" fill="#d4a574"/>
            <ellipse cx="95" cy="63" rx="30" ry="6" fill="#152e5a"/>
            <rect x="68" y="42" width="54" height="22" rx="5" fill="#1e3a6e"/>
            <rect x="68" y="58" width="54" height="5" rx="2" fill="#a07a20"/>
            <ellipse cx="87" cy="82" rx="4" ry="4.5" fill="#fff"/>
            <ellipse cx="103" cy="82" rx="4" ry="4.5" fill="#fff"/>
            <circle cx="88" cy="83" r="2.5" fill="#2a2a4a"/>
            <circle cx="104" cy="83" r="2.5" fill="#2a2a4a"/>
            <path d="M83 76 Q87 74 91 76" stroke="#5a3a1a" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M99 76 Q103 74 107 76" stroke="#5a3a1a" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M90 93 Q95 97 100 93" stroke="#a07050" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M128 130 Q144 116 151 107" stroke="#1e3a6e" strokeWidth="12" strokeLinecap="round" fill="none"/>
            <circle cx="157" cy="98" r="18" fill="none" stroke="#a07a20" strokeWidth="3.5"/>
            <circle cx="157" cy="98" r="14" fill="#1a3a6e" opacity=".4"/>
            <line x1="169" y1="109" x2="179" y2="122" stroke="#a07a20" strokeWidth="5" strokeLinecap="round"/>
            <path d="M62 132 Q49 142 45 154" stroke="#1e3a6e" strokeWidth="12" strokeLinecap="round" fill="none"/>
            <rect x="33" y="149" width="20" height="26" rx="3" fill="#fff" opacity=".9"/>
          </svg>

          <h1 className="hero-title">Sistema Integral<br/>de Investigaciones</h1>
          <p className="hero-sub">Registro de citas · Gestión de agentes</p>

          <div className="home-buttons">
            <button className="btn-home-primary" onClick={() => nav('/cita')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.5">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              Solicitar Cita
            </button>
            <button className="btn-home-gold" onClick={() => nav('/login')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              Acceso Personal
            </button>
            <button className="btn-home-dark" onClick={() => nav('/qr')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/>
              </svg>
              Código QR / Enlace
            </button>
          </div>
        </div>

        <div style={{padding:'.9rem',textAlign:'center',fontSize:'.72rem',color:'#5a6a80'}}>
          © 2025 Ministerio Público · SIRI v2.0
        </div>
      </div>
    </div>
  )
}
