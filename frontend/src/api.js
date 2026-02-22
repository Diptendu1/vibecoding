/**
 * api.js — Centralized API client for the Tansen Classes backend.
 *
 * All requests go to /api/* which Vite proxies to http://localhost:5000
 * in development.  In production the same origin serves both the built
 * React bundle and the Flask app, so no extra config is needed.
 */

const BASE = '/api'

async function request(method, path, body) {
    const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
    }
    if (body !== undefined) opts.body = JSON.stringify(body)

    const res = await fetch(`${BASE}${path}`, opts)
    const json = await res.json().catch(() => ({}))

    if (!res.ok) {
        // Normalise backend error shapes into a single string
        const msg = json.error || json.message || `HTTP ${res.status}`
        throw new Error(msg)
    }
    return json
}

/* ─── Auth ─────────────────────────────────────────────────────── */

/** Returns { user: { id, username, role }, message } */
export const apiLogin = (username, password) =>
    request('POST', '/auth/login', { username, password })

/** Change the logged-in user's own password. */
export const apiChangePassword = (username, oldPassword, newPassword) =>
    request('PUT', '/auth/change-password', {
        username,
        old_password: oldPassword,
        new_password: newPassword,
    })

/* ─── Users (admin) ─────────────────────────────────────────── */

/** List all users. */
export const apiGetUsers = () => request('GET', '/users/')

/** Create a user. Body: { username, password, role }. */
export const apiCreateUser = (username, password, role = 'user') =>
    request('POST', '/users/', { username, password, role })

/** Delete a user by id. */
export const apiDeleteUser = (userId) => request('DELETE', `/users/${userId}`)

/* ─── Attendance ─────────────────────────────────────────────── */

/**
 * Fetch attendance records for one user.
 * @param {number} userId
 * @param {string} [month]  Optional "YYYY-MM" filter.
 */
export const apiGetUserAttendance = (userId, month) => {
    const qs = month ? `?month=${month}` : ''
    return request('GET', `/attendance/user/${userId}${qs}`)
}

/** Fetch all user attendance records (admin view). */
export const apiGetAllAttendance = (month) => {
    const qs = month ? `?month=${month}` : ''
    return request('GET', `/attendance/all${qs}`)
}

/** Punch-in for today. */
export const apiPunchIn = (userId) =>
    request('POST', '/attendance/punch-in', { user_id: userId })

/** Punch-out for today. */
export const apiPunchOut = (userId) =>
    request('POST', '/attendance/punch-out', { user_id: userId })

/**
 * Fetch the summary stats for a user in a month.
 * @param {number} userId
 * @param {string} [month]  "YYYY-MM" (defaults to current month on server).
 */
export const apiGetSummary = (userId, month) => {
    const qs = month ? `?month=${month}` : ''
    return request('GET', `/attendance/summary/${userId}${qs}`)
}
