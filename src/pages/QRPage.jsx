import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'

export default function QRPage() {
  const [copied, setCopied] = useState(false)
  const appUrl = window.location.origin

  function copyLink() {
    navigator.clipboard.writeText(appUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="screen">
      <div className="topbar">
        <Link to="/" className="back-btn" title="Volver al inicio">←</Link>
        <span className="topbar-title">Acceso Rápido</span>
      </div>

      <div className="body">
        <div className="qr-box">
          <p style={{fontSize:'.9rem',fontWeight:'700',color:'var(--navy)',marginBottom:'1rem'}}>
            Escanea para ingresar al sistema
          </p>
          <div style={{display:'inline-block',padding:'12px',background:'#fff',borderRadius:'10px',border:'2px solid var(--border)',marginBottom:'1rem'}}>
            <QRCodeSVG value={appUrl} size={180} level="M" includeMargin={false}/>
          </div>
          <p style={{fontSize:'.8rem',color:'var(--muted)',fontWeight:'600',marginBottom:'1rem',wordBreak:'break-all'}}>
            {appUrl}
          </p>
          <button className="btn-primary" style={{marginTop:0}} onClick={copyLink}>
            {copied ? '¡Enlace copiado! ✓' : 'Copiar enlace del sistema'}
          </button>
          {copied && <div className="success-box" style={{marginTop:'.75rem'}}>¡Enlace copiado al portapapeles!</div>}
        </div>

        <div style={{background:'#fff',border:'2px solid var(--border)',borderRadius:'12px',padding:'1.1rem',marginBottom:'.9rem'}}>
          <p style={{fontSize:'.82rem',fontWeight:'700',color:'var(--navy)',marginBottom:'.5rem'}}>¿Cómo compartir el sistema?</p>
          <p style={{fontSize:'.8rem',color:'var(--muted)',lineHeight:'1.6'}}>
            1. Copia el enlace y compártelo por cualquier medio (WhatsApp, correo, etc.)<br/>
            2. Imprime o muestra el código QR en tu oficina<br/>
            3. Los ciudadanos podrán acceder desde cualquier dispositivo con internet
          </p>
        </div>

        <Link to="/" className="btn-outline" style={{display:'block',textAlign:'center',textDecoration:'none'}}>
          ← Volver al inicio
        </Link>
      </div>
    </div>
  )
}
