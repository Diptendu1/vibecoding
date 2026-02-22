import { useState, useEffect, useCallback } from 'react'
import './AdminDashboard.css'
import GuitarLogo from './GuitarLogo'
import { apiGetUsers, apiCreateUser, apiDeleteUser, apiGetAllAttendance } from './api'

const calcHours = (entry, exit) => {
    if (!entry || !exit) return null
    const [eh, em] = entry.split(':').map(Number)
    const [xh, xm] = exit.split(':').map(Number)
    const mins = (xh * 60 + xm) - (eh * 60 + em)
    if (mins <= 0) return null
    return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

const fmtDate = (dateStr) => {
    const [y, m, d] = dateStr.split('-')
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const initials = (name) => name?.[0]?.toUpperCase() || 'U'

/**
 * Count working days (Mon–Sat) in year/month (0-indexed month)
 * from day 1 up to and including upToDay.
 */
const workingDaysInMonth = (year, month, upToDay) => {
    let count = 0
    for (let d = 1; d <= upToDay; d++) {
        const dow = new Date(year, month, d).getDay()
        if (dow !== 0) count++ // exclude Sundays
    }
    return count
}

/**
 * Convert API attendance list (for all users) into a per-user record map:
 * { userId: { "YYYY-MM-DD": { entry:"HH:MM", exit:"HH:MM", ... }, ...}, ... }
 */
const buildAttendanceMap = (list) => {
    const map = {}
    list.forEach(r => {
        if (!map[r.user_id]) map[r.user_id] = {}
        map[r.user_id][r.work_date] = {
            entry: r.entry_time ? r.entry_time.slice(0, 5) : '',
            exit: r.exit_time ? r.exit_time.slice(0, 5) : '',
            notes: r.notes || '',
        }
    })
    return map
}

const PAGES = { overview: 'overview', users: 'users', attendance: 'attendance' }

export default function AdminDashboard({ user, userId, onLogout }) {
    const [page, setPage] = useState(PAGES.overview)
    const [users, setUsers] = useState([])
    const [attendanceByUser, setAttendanceByUser] = useState({}) // { userId: { dateStr: {...} } }
    const [search, setSearch] = useState('')
    const [toast, setToast] = useState(null)
    const [confirm, setConfirm] = useState(null)   // { id, username }

    /* add-user form */
    const [newUsername, setNewUsername] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [newRole, setNewRole] = useState('user')
    const [addError, setAddError] = useState('')
    const [addSuccess, setAddSuccess] = useState('')

    const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500) }

    const refresh = useCallback(async () => {
        try {
            const [userList, attendList] = await Promise.all([
                apiGetUsers(),
                apiGetAllAttendance(),
            ])
            setUsers(userList)
            setAttendanceByUser(buildAttendanceMap(attendList))
        } catch (e) {
            showToast(`⚠️ Failed to load data: ${e.message}`)
        }
    }, [])

    useEffect(() => { refresh() }, [refresh])

    /* ── stats ── */
    const todayDate = new Date()
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`
    const todayYear = todayDate.getFullYear()
    const todayMonth = todayDate.getMonth()   // 0-indexed
    const todayDay = todayDate.getDate()

    const totalUsers = users.filter(u => u.role !== 'admin').length
    const totalPunchDays = Object.values(attendanceByUser).reduce(
        (acc, rec) => acc + Object.keys(rec).filter(k => rec[k]?.entry).length, 0
    )
    const todayPunches = Object.values(attendanceByUser).filter(rec => rec[todayStr]?.entry).length

    /* ── add user ── */
    const handleAddUser = async (e) => {
        e.preventDefault()
        setAddError(''); setAddSuccess('')
        try {
            const data = await apiCreateUser(newUsername, newPassword, newRole)
            setAddSuccess(`✅ User "${data.user.username}" created successfully!`)
            setNewUsername(''); setNewPassword(''); setNewRole('user')
            refresh()
            setTimeout(() => setAddSuccess(''), 3500)
        } catch (err) {
            setAddError(err.message || 'Failed to create user.')
        }
    }

    /* ── delete user ── */
    const handleDeleteConfirm = (id, username) => setConfirm({ id, username })
    const handleDeleteExecute = async () => {
        if (!confirm) return
        try {
            await apiDeleteUser(confirm.id)
            showToast(`🗑 User "${confirm.username}" deleted.`)
            refresh()
        } catch (err) {
            showToast(`❌ ${err.message}`)
        } finally {
            setConfirm(null)
        }
    }

    /* ── filtered users (exclude admin from list) ── */
    const filteredUsers = users
        .filter(u => u.role !== 'admin')
        .filter(u => u.username.toLowerCase().includes(search.toLowerCase()))

    /* ─────────────────────── render ── */
    return (
        <div className="admin-page">
            {/* ── topbar ── */}
            <header className="admin-topbar">
                <div className="admin-brand">
                    <GuitarLogo size={30} />
                    Tansen Classes
                </div>
                <span className="admin-badge">⚙️ Admin</span>

                <div className="admin-topbar-right">
                    <div className="admin-avatar">{initials(user)}</div>
                    <button id="admin-logout-btn" className="admin-logout-btn" onClick={onLogout}>
                        Log out
                    </button>
                </div>
            </header>

            <div className="admin-body">
                {/* ── sidebar ── */}
                <nav className="admin-sidebar">
                    <span className="sidebar-label">Menu</span>
                    {[
                        { id: PAGES.overview, icon: '📊', label: 'Overview' },
                        { id: PAGES.users, icon: '👥', label: 'Users' },
                        { id: PAGES.attendance, icon: '📅', label: 'Attendance' },
                    ].map(item => (
                        <button
                            key={item.id}
                            id={`sidebar-${item.id}`}
                            className={`sidebar-link${page === item.id ? ' active' : ''}`}
                            onClick={() => setPage(item.id)}
                        >
                            <span className="sidebar-link-icon">{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>

                {/* ── main content ── */}
                <main className="admin-content">

                    {/* ════════ OVERVIEW ════════ */}
                    {page === PAGES.overview && (
                        <>
                            <h2 className="admin-section-title">Welcome back, {user} 👋</h2>
                            <p className="admin-section-sub">Here's a snapshot of your organisation.</p>

                            <div className="admin-stats-grid">
                                {[
                                    { icon: '👥', value: totalUsers, label: 'Total Users' },
                                    { icon: '📅', value: todayPunches, label: "Today's Punches" },
                                    { icon: '📋', value: totalPunchDays, label: 'All-time Punches' },
                                    { icon: '🔑', value: users.filter(u => u.role === 'admin').length, label: 'Admins' },
                                ].map(s => (
                                    <div key={s.label} className="admin-stat-card">
                                        <span className="admin-stat-icon">{s.icon}</span>
                                        <span className="admin-stat-value">{s.value}</span>
                                        <span className="admin-stat-label">{s.label}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Quick links */}
                            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                <button className="add-user-btn" onClick={() => setPage(PAGES.users)}>
                                    👥 Manage Users
                                </button>
                                <button className="add-user-btn" style={{ background: 'rgba(56,189,248,0.15)', color: 'var(--color-accent)', boxShadow: 'none', border: '1px solid rgba(56,189,248,0.25)' }} onClick={() => setPage(PAGES.attendance)}>
                                    📅 View Attendance
                                </button>
                            </div>
                        </>
                    )}

                    {/* ════════ USERS ════════ */}
                    {page === PAGES.users && (
                        <>
                            <h2 className="admin-section-title">User Management</h2>
                            <p className="admin-section-sub">Add or remove user accounts for the organisation.</p>

                            {/* ── add-user form ── */}
                            <div className="add-user-card">
                                <div className="add-user-card-title">➕ Add New User</div>
                                <form id="add-user-form" onSubmit={handleAddUser}>
                                    <div className="add-user-form">
                                        <div className="add-user-field">
                                            <label className="add-user-label" htmlFor="new-username">Username</label>
                                            <input
                                                id="new-username"
                                                className="add-user-input"
                                                placeholder="e.g. john_doe"
                                                value={newUsername}
                                                onChange={e => { setNewUsername(e.target.value); setAddError('') }}
                                                autoComplete="off"
                                            />
                                        </div>

                                        <div className="add-user-field">
                                            <label className="add-user-label" htmlFor="new-password">Password</label>
                                            <input
                                                id="new-password"
                                                type="password"
                                                className="add-user-input"
                                                placeholder="Min 6 characters"
                                                value={newPassword}
                                                onChange={e => { setNewPassword(e.target.value); setAddError('') }}
                                                autoComplete="new-password"
                                            />
                                        </div>

                                        <div className="add-user-field">
                                            <label className="add-user-label" htmlFor="new-role">Role</label>
                                            <select
                                                id="new-role"
                                                className="add-user-select"
                                                value={newRole}
                                                onChange={e => setNewRole(e.target.value)}
                                            >
                                                <option value="user">User</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </div>

                                        <button id="add-user-submit-btn" type="submit" className="add-user-btn">
                                            Add User
                                        </button>
                                    </div>

                                    {addError && <div className="add-user-error">⚠️ {addError}</div>}
                                    {addSuccess && <div className="add-user-success">{addSuccess}</div>}
                                </form>
                            </div>

                            {/* ── users table ── */}
                            <div className="users-table-card">
                                <div className="users-table-header">
                                    <span className="users-table-title">All Users</span>
                                    <span className="users-count-badge">{filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}</span>
                                    <input
                                        id="user-search-input"
                                        className="users-table-search"
                                        placeholder="🔍 Search users…"
                                        value={search}
                                        onChange={e => setSearch(e.target.value)}
                                    />
                                </div>

                                <table className="users-table">
                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Role</th>
                                            <th>Punched (Month)</th>
                                            <th>Absent (Month)</th>
                                            <th>Created</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                                                    No users found.
                                                </td>
                                            </tr>
                                        ) : filteredUsers.map(u => {
                                            const rec = attendanceByUser[u.id] || {}
                                            const prefix = `${todayYear}-${String(todayMonth + 1).padStart(2, '0')}-`
                                            const punchedMonth = Object.keys(rec).filter(k => k.startsWith(prefix) && rec[k]?.entry).length
                                            const working = workingDaysInMonth(todayYear, todayMonth, todayDay)
                                            const absent = Math.max(0, working - punchedMonth)
                                            const created = u.created_at
                                                ? new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                                                : '—'
                                            return (
                                                <tr key={u.id}>
                                                    <td>
                                                        <div className="user-cell">
                                                            <div className={`user-cell-avatar user-cell-avatar--${u.role}`}>
                                                                {initials(u.username)}
                                                            </div>
                                                            <span className="user-cell-name">{u.username}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className={`role-badge role-badge--${u.role}`}>{u.role}</span>
                                                    </td>
                                                    <td>{punchedMonth}</td>
                                                    <td>
                                                        <span className={`absent-badge${absent === 0 ? ' absent-badge--zero' : ''}`}>
                                                            {absent}
                                                        </span>
                                                    </td>
                                                    <td style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>{created}</td>
                                                    <td>
                                                        <button
                                                            id={`delete-user-${u.username}`}
                                                            className="delete-user-btn"
                                                            disabled={u.role === 'admin'}
                                                            onClick={() => handleDeleteConfirm(u.id, u.username)}
                                                        >
                                                            🗑 Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {/* ════════ ATTENDANCE ════════ */}
                    {page === PAGES.attendance && (
                        <>
                            <h2 className="admin-section-title">Attendance Records</h2>
                            <p className="admin-section-sub">All user punch-in / punch-out records across the organisation.</p>

                            <div className="attend-grid">
                                {users.filter(u => u.role !== 'admin').map(u => {
                                    const rec = attendanceByUser[u.id] || {}
                                    const days = Object.keys(rec)
                                        .filter(k => rec[k]?.entry)
                                        .sort((a, b) => b.localeCompare(a))
                                        .slice(0, 10)
                                    const prefix = `${todayYear}-${String(todayMonth + 1).padStart(2, '0')}-`
                                    const punchedMonth = Object.keys(rec).filter(k => k.startsWith(prefix) && rec[k]?.entry).length
                                    const working = workingDaysInMonth(todayYear, todayMonth, todayDay)
                                    const absent = Math.max(0, working - punchedMonth)

                                    return (
                                        <div key={u.id} className="attend-card">
                                            <div className="attend-card-head">
                                                <div className="attend-card-user">
                                                    <div className="user-cell-avatar user-cell-avatar--user" style={{ width: 28, height: 28, fontSize: '0.72rem' }}>
                                                        {initials(u.username)}
                                                    </div>
                                                    {u.username}
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                                    <span className="attend-card-count">{days.length} present</span>
                                                    <span className={`absent-badge${absent === 0 ? ' absent-badge--zero' : ''}`}>
                                                        {absent} absent
                                                    </span>
                                                </div>
                                            </div>

                                            {days.length === 0
                                                ? <p className="attend-empty">No punches yet.</p>
                                                : (
                                                    <div className="attend-record-list">
                                                        {days.map(k => {
                                                            const r = rec[k]
                                                            const hrs = calcHours(r.entry, r.exit)
                                                            return (
                                                                <div key={k} className="attend-record-item">
                                                                    <span className="attend-record-date">{fmtDate(k)}</span>
                                                                    <span className="attend-record-times">
                                                                        {r.entry || '--:--'} → {r.exit || '--:--'}
                                                                    </span>
                                                                    {hrs && <span className="attend-record-hrs">{hrs}</span>}
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                )
                                            }
                                        </div>
                                    )
                                })}

                                {users.filter(u => u.role !== 'admin').length === 0 && (
                                    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                        No users to display. Add users first.
                                    </p>
                                )}
                            </div>
                        </>
                    )}
                </main>
            </div>

            {/* ── Delete confirm overlay ── */}
            {confirm && (
                <div className="confirm-overlay" onClick={() => setConfirm(null)}>
                    <div className="confirm-box" onClick={e => e.stopPropagation()}>
                        <div className="confirm-title">Delete user?</div>
                        <p className="confirm-msg">
                            Are you sure you want to delete <strong>{confirm.username}</strong>?
                            This action cannot be undone and all their data will be removed.
                        </p>
                        <div className="confirm-actions">
                            <button className="confirm-cancel-btn" onClick={() => setConfirm(null)}>Cancel</button>
                            <button id="confirm-delete-btn" className="confirm-delete-btn" onClick={handleDeleteExecute}>
                                🗑 Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Toast ── */}
            {toast && <div className="admin-toast">{toast}</div>}
        </div>
    )
}
