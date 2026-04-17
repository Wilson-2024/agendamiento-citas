import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Booking from './pages/Booking'
import Login from './pages/Login'
import AgentRegister from './pages/AgentRegister'
import AgentDashboard from './pages/AgentDashboard'
import AdminPanel from './pages/AdminPanel'
import QRPage from './pages/QRPage'
import { useAuth } from './hooks/useAuth'

function PrivateRoute({ children, role }) {
  const { user, userData, loading } = useAuth()
  if (loading) return <div className="loading">Cargando...</div>
  if (!user) return <Navigate to="/login" />
  if (role && userData?.role !== role) return <Navigate to="/" />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/cita" element={<Booking />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro-agente" element={<AgentRegister />} />
      <Route path="/qr" element={<QRPage />} />
      <Route path="/agente" element={
        <PrivateRoute role="agent">
          <AgentDashboard />
        </PrivateRoute>
      } />
      <Route path="/admin" element={
        <PrivateRoute role="admin">
          <AdminPanel />
        </PrivateRoute>
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
