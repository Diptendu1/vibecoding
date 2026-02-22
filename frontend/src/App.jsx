import { useState } from 'react'
import Login from './Login'
import Dashboard from './Dashboard'
import AdminDashboard from './AdminDashboard'

const SESSION_KEY = 'tansen_session'

const loadSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const persistSession = (session) => {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else localStorage.removeItem(SESSION_KEY)
}

export default function App() {
  const [session, setSession] = useState(() => loadSession())

  // onLogin now receives the full user object: { id, username, role, ... }
  const handleLogin = (user) => {
    const s = { id: user.id, username: user.username, role: user.role }
    persistSession(s)
    setSession(s)
  }

  const handleLogout = () => {
    persistSession(null)
    setSession(null)
  }

  if (!session) {
    return <Login onLogin={handleLogin} />
  }

  if (session.role === 'admin') {
    return <AdminDashboard user={session.username} userId={session.id} onLogout={handleLogout} />
  }

  return <Dashboard user={session.username} userId={session.id} onLogout={handleLogout} />
}
