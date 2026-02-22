import { useState, useEffect, useCallback } from 'react'
import './Dashboard.css'
import GuitarLogo from './GuitarLogo'
import { apiGetUserAttendance, apiPunchIn, apiPunchOut } from './api'

/* ─── helpers ─────────────────────────────────── */
const today = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const fmtDate = (dateStr) => {
    const [y, m, d] = dateStr.split('-')
    const dt = new Date(y, m - 1, d)
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const calcHours = (entry, exit) => {
    if (!entry || !exit) return null
    const [eh, em] = entry.split(':').map(Number)
    const [xh, xm] = exit.split(':').map(Number)
    const mins = (xh * 60 + xm) - (eh * 60 + em)
    if (mins <= 0) return null
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return `${h}h ${m}m`
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Convert an API attendance record array into the keyed map the UI uses:
 * { "YYYY-MM-DD": { entry: "HH:MM", exit: "HH:MM", notes: "..." }, ... }
 */
const recordsToMap = (list) => {
    const map = {}
    list.forEach(r => {
        map[r.work_date] = {
            entry: r.entry_time ? r.entry_time.slice(0, 5) : '',
            exit: r.exit_time ? r.exit_time.slice(0, 5) : '',
            notes: r.notes || '',
            id: r.id,
        }
    })
    return map
}

/* ─── component ──────────────────────────────── */
export default function Dashboard({ user, userId, onLogout }) {
    const [records, setRecords] = useState({})
    const [viewYear, setViewYear] = useState(new Date().getFullYear())
    const [viewMonth, setViewMonth] = useState(new Date().getMonth())   // 0-indexed
    const [selected, setSelected] = useState(today())
    const [form, setForm] = useState({ entry: '', exit: '', notes: '' })
    const [toast, setToast] = useState(null)
    const [loading, setLoading] = useState(false)

    /* ── fetch attendance from backend ── */
    const fetchAttendance = useCallback(async () => {
        if (!userId) return
        try {
            const month = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
            const list = await apiGetUserAttendance(userId, month)
            setRecords(prev => ({ ...prev, ...recordsToMap(list) }))
        } catch (e) {
            showToast(`⚠️ Could not load attendance: ${e.message}`)
        }
    }, [userId, viewYear, viewMonth])

    useEffect(() => {
        fetchAttendance()
    }, [fetchAttendance])

    /* sync form when selected day changes */
    useEffect(() => {
        const rec = records[selected] || {}
        setForm({ entry: rec.entry || '', exit: rec.exit || '', notes: rec.notes || '' })
    }, [selected, records])

    const showToast = (msg) => {
        setToast(msg)
        setTimeout(() => setToast(null), 2500)
    }

    /* ── calendar math ── */
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay()  // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const todayStr = today()

    const prevMonth = () => {
        if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
        else setViewMonth(m => m - 1)
    }
    const nextMonth = () => {
        const now = new Date()
        if (viewYear > now.getFullYear() || (viewYear === now.getFullYear() && viewMonth >= now.getMonth())) return
        if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
        else setViewMonth(m => m + 1)
    }

    const dateStr = (d) =>
        `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

    const isFuture = (d) => dateStr(d) > todayStr
    const isToday = (d) => dateStr(d) === todayStr

    const dayStatus = (d) => {
        const rec = records[dateStr(d)]
        if (!rec) return 'none'
        if (rec.entry && rec.exit) return 'complete'
        if (rec.entry || rec.exit) return 'partial'
        return 'none'
    }

    /* ── stats ── */
    const allKeys = Object.keys(records)
    const totalDays = allKeys.filter(k => records[k]?.entry).length
    const completeDays = allKeys.filter(k => records[k]?.entry && records[k]?.exit).length
    const totalMins = allKeys.reduce((acc, k) => {
        const r = records[k]
        if (!r?.entry || !r?.exit) return acc
        const [eh, em] = r.entry.split(':').map(Number)
        const [xh, xm] = r.exit.split(':').map(Number)
        const mins = (xh * 60 + xm) - (eh * 60 + em)
        return acc + (mins > 0 ? mins : 0)
    }, 0)
    const totalHrsDisplay = totalMins ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m` : '0h'

    // This month only
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`
    const monthDays = allKeys.filter(k => k.startsWith(monthPrefix) && records[k]?.entry).length

    /* ── quick punch (today) ── */
    const quickPunchIn = async () => {
        if (!userId) return
        setLoading(true)
        try {
            const data = await apiPunchIn(userId)
            // Update local map immediately with the returned record
            const r = data.record
            setRecords(prev => ({
                ...prev,
                [r.work_date]: {
                    entry: r.entry_time ? r.entry_time.slice(0, 5) : '',
                    exit: r.exit_time ? r.exit_time.slice(0, 5) : '',
                    notes: r.notes || '',
                    id: r.id,
                }
            }))
            setSelected(todayStr)
            showToast(`✅ Punched In at ${r.entry_time?.slice(0, 5)}`)
        } catch (e) {
            showToast(`⚠️ ${e.message}`)
        } finally {
            setLoading(false)
        }
    }

    const quickPunchOut = async () => {
        if (!userId) return
        setLoading(true)
        try {
            const data = await apiPunchOut(userId)
            const r = data.record
            setRecords(prev => ({
                ...prev,
                [r.work_date]: {
                    entry: r.entry_time ? r.entry_time.slice(0, 5) : '',
                    exit: r.exit_time ? r.exit_time.slice(0, 5) : '',
                    notes: r.notes || '',
                    id: r.id,
                }
            }))
            setSelected(todayStr)
            showToast(`🏁 Punched Out at ${r.exit_time?.slice(0, 5)}`)
        } catch (e) {
            showToast(`⚠️ ${e.message}`)
        } finally {
            setLoading(false)
        }
    }

    /* ── is the selected date today? ── */
    const isSelectedToday = selected === todayStr

    const todayRec = records[todayStr] || {}
    const punchedIn = !!todayRec.entry
    const punchedOut = !!todayRec.exit

    /* ── recent (last 5 punched days) ── */
    const recentEntries = allKeys
        .filter(k => records[k]?.entry)
        .sort((a, b) => b.localeCompare(a))
        .slice(0, 5)

    /* ─────────────────────────────────── render ── */
    return (
        <div className="dashboard">
            {/* ── top bar ── */}
            <header className="dash-topbar">
                <div className="dash-brand">
                    <GuitarLogo size={32} />
                    Tansen Classes
                </div>

                <div className="dash-user">
                    <div className="dash-avatar">{user?.[0] || 'U'}</div>
                    <span className="dash-username">{user}</span>
                    <button id="dash-logout-btn" className="dash-logout-btn" onClick={onLogout}>
                        Log out
                    </button>
                </div>
            </header>

            {/* ── body ── */}
            <div className="dash-body">
                {/* LEFT — stats + calendar */}
                <div>
                    {/* stats row */}
                    <div className="stats-row">
                        {[
                            { icon: '📅', value: monthDays, label: 'Days This Month' },
                            { icon: '✅', value: completeDays, label: 'Full Days' },
                            { icon: '⏱️', value: totalHrsDisplay, label: 'Total Hours' },
                            { icon: '📋', value: totalDays, label: 'Total Punches' },
                        ].map(s => (
                            <div key={s.label} className="stat-card">
                                <span className="stat-card-icon">{s.icon}</span>
                                <span className="stat-card-value">{s.value}</span>
                                <span className="stat-card-label">{s.label}</span>
                            </div>
                        ))}
                    </div>

                    {/* calendar */}
                    <div className="calendar-panel">
                        {/* month nav */}
                        <div className="cal-nav">
                            <button id="cal-prev-btn" className="cal-nav-btn" onClick={prevMonth}>‹</button>
                            <span className="cal-month-label">{MONTH_NAMES[viewMonth]} {viewYear}</span>
                            <button id="cal-next-btn" className="cal-nav-btn" onClick={nextMonth}>›</button>
                        </div>

                        {/* day-of-week headers */}
                        <div className="cal-dow">
                            {DAYS_OF_WEEK.map(d => <span key={d}>{d}</span>)}
                        </div>

                        {/* grid */}
                        <div className="cal-grid">
                            {/* leading empty cells */}
                            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                                <div key={`e-${i}`} className="cal-day cal-day--empty" />
                            ))}

                            {/* actual days */}
                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                                const ds = dateStr(d)
                                const st = dayStatus(d)
                                const fut = isFuture(d)
                                const tod = isToday(d)
                                const sel = ds === selected

                                let cls = 'cal-day'
                                if (fut) cls += ' cal-day--future'
                                if (tod) cls += ' cal-day--today'
                                if (st === 'complete') cls += ' cal-day--punched'
                                else if (st === 'partial') cls += ' cal-day--partial'
                                if (sel) cls += ' cal-day--selected'

                                return (
                                    <div
                                        key={d}
                                        id={`cal-day-${ds}`}
                                        className={cls}
                                        onClick={() => !fut && setSelected(ds)}
                                    >
                                        <span className="cal-day-num">{d}</span>
                                        {st !== 'none' && !fut && <span className="cal-day-dot" />}
                                    </div>
                                )
                            })}
                        </div>

                        {/* legend */}
                        <div className="cal-legend">
                            <div className="legend-item"><span className="legend-dot legend-dot--today" />Today</div>
                            <div className="legend-item"><span className="legend-dot legend-dot--complete" />Complete</div>
                            <div className="legend-item"><span className="legend-dot legend-dot--partial" />Partial</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT — punch + detail */}
                <div className="entry-panel">

                    {/* ── Today quick punch ── */}
                    <div className="punch-card">
                        <div className="punch-card-header">
                            <span className="punch-card-title">⏰ Quick Punch — Today</span>
                            <span className="punch-date-badge">{fmtDate(todayStr)}</span>
                        </div>

                        <div className="punch-actions">
                            <button
                                id="quick-punch-in-btn"
                                className="punch-btn punch-btn--in"
                                onClick={quickPunchIn}
                                disabled={punchedIn || loading}
                            >
                                ▶ Punch In
                            </button>
                            <button
                                id="quick-punch-out-btn"
                                className="punch-btn punch-btn--out"
                                onClick={quickPunchOut}
                                disabled={!punchedIn || punchedOut || loading}
                            >
                                ■ Punch Out
                            </button>
                        </div>

                        <div className="punch-status">
                            <span className={`punch-status-dot punch-status-dot--${punchedIn && !punchedOut ? 'in' : punchedOut ? 'out' : 'none'}`} />
                            {punchedOut
                                ? `Signed out at ${todayRec.exit} · ${calcHours(todayRec.entry, todayRec.exit) || '–'} hrs`
                                : punchedIn
                                    ? `Signed in at ${todayRec.entry} — still working`
                                    : 'Not punched in yet'}
                        </div>
                    </div>

                    {/* ── Day detail (view-only for non-today) ── */}
                    <div className="detail-card">
                        <div className="detail-header">
                            <span className="detail-title">📝 Day Entry</span>
                            <span className="detail-date">{fmtDate(selected)}</span>
                        </div>

                        {/* Backdating lock notice */}
                        {!isSelectedToday && (
                            <div className="backdate-notice">
                                🔒 <strong>View only</strong> — backdated punching is not allowed.
                            </div>
                        )}

                        <div className="detail-form">
                            <div className="detail-row">
                                <div className="detail-field">
                                    <label className="detail-label" htmlFor="entry-time-input">Entry Time</label>
                                    <input
                                        id="entry-time-input"
                                        type="time"
                                        className="detail-input"
                                        value={form.entry}
                                        disabled
                                        readOnly
                                    />
                                </div>
                                <div className="detail-field">
                                    <label className="detail-label" htmlFor="exit-time-input">Exit Time</label>
                                    <input
                                        id="exit-time-input"
                                        type="time"
                                        className="detail-input"
                                        value={form.exit}
                                        disabled
                                        readOnly
                                    />
                                </div>
                            </div>

                            {/* hours worked */}
                            {form.entry && form.exit && calcHours(form.entry, form.exit) && (
                                <div className="detail-hours-badge">
                                    ⏱ Hours worked: <strong>{calcHours(form.entry, form.exit)}</strong>
                                </div>
                            )}

                            <div className="detail-field">
                                <label className="detail-label" htmlFor="notes-input">Notes</label>
                                <textarea
                                    id="notes-input"
                                    className="detail-notes"
                                    placeholder=""
                                    value={form.notes}
                                    disabled
                                    readOnly
                                />
                            </div>

                            {!isSelectedToday && (
                                <div className="locked-action-notice">
                                    Use the Quick Punch buttons above to record today&apos;s entry.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── Recent entries ── */}
                    <div className="recent-card">
                        <span className="recent-title">🗂 Recent Entries</span>
                        {recentEntries.length === 0
                            ? <div className="empty-state">No entries yet. Start punching!</div>
                            : (
                                <div className="recent-list">
                                    {recentEntries.map(key => {
                                        const rec = records[key]
                                        const hrs = calcHours(rec.entry, rec.exit)
                                        const st = rec.entry && rec.exit ? 'complete' : 'partial'
                                        return (
                                            <div
                                                key={key}
                                                className="recent-item"
                                                onClick={() => {
                                                    const [y, m] = key.split('-').map(Number)
                                                    setViewYear(y); setViewMonth(m - 1); setSelected(key)
                                                }}
                                            >
                                                <span className={`recent-item-dot`} style={{ background: st === 'complete' ? 'var(--color-success)' : '#fbbf24' }} />
                                                <span className="recent-item-date">{fmtDate(key)}</span>
                                                <span className="recent-item-times">
                                                    {rec.entry || '--:--'} → {rec.exit || '--:--'}
                                                </span>
                                                {hrs && <span className="recent-item-hours">{hrs}</span>}
                                            </div>
                                        )
                                    })}
                                </div>
                            )
                        }
                    </div>
                </div>
            </div>

            {/* ── Toast ── */}
            {toast && <div className="toast">{toast}</div>}
        </div>
    )
}
