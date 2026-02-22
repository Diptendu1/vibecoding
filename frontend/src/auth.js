/**
 * auth.js — Shared user store backed by localStorage.
 * Seeded on first load with one admin and one demo user.
 */

const USERS_KEY = 'tansen_users'

const DEFAULT_USERS = [
    { username: 'admin', password: 'admin123', role: 'admin', createdAt: new Date().toISOString() },
    { username: 'demo', password: 'password123', role: 'user', createdAt: new Date().toISOString() },
]

/** Load users from localStorage, seeding defaults if empty. */
export function loadUsers() {
    try {
        const raw = localStorage.getItem(USERS_KEY)
        const parsed = raw ? JSON.parse(raw) : null
        if (!parsed || !parsed.length) {
            saveUsers(DEFAULT_USERS)
            return DEFAULT_USERS
        }
        return parsed
    } catch {
        saveUsers(DEFAULT_USERS)
        return DEFAULT_USERS
    }
}

export function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

/** Returns the matching user object or null. */
export function authenticate(username, password) {
    const users = loadUsers()
    return users.find(
        u => u.username.toLowerCase() === username.toLowerCase().trim() &&
            u.password === password
    ) || null
}

/** Add a new user. Returns { ok, error }. */
export function addUser({ username, password, role = 'user' }) {
    const users = loadUsers()
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase().trim())) {
        return { ok: false, error: 'Username already exists.' }
    }
    if (!username.trim() || !password.trim()) {
        return { ok: false, error: 'Username and password are required.' }
    }
    if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' }
    }
    const newUser = { username: username.trim(), password, role, createdAt: new Date().toISOString() }
    saveUsers([...users, newUser])
    return { ok: true }
}

/** Delete a user by username. Returns { ok, error }. */
export function deleteUser(username) {
    if (username === 'admin') return { ok: false, error: 'Cannot delete the admin account.' }
    const users = loadUsers()
    const filtered = users.filter(u => u.username !== username)
    if (filtered.length === users.length) return { ok: false, error: 'User not found.' }
    saveUsers(filtered)
    return { ok: true }
}

/** Change a user's password. */
export function changePassword(username, newPassword) {
    if (newPassword.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }
    const users = loadUsers()
    const updated = users.map(u => u.username === username ? { ...u, password: newPassword } : u)
    saveUsers(updated)
    return { ok: true }
}
