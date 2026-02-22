import { useState } from 'react'
import './Login.css'
import GuitarLogo from './GuitarLogo'
import { apiLogin } from './api'

export default function Login({ onLogin }) {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!username.trim() || !password.trim()) {
            setError('Please fill in both fields.')
            return
        }

        setLoading(true)
        try {
            const data = await apiLogin(username.trim(), password)
            // data.user = { id, username, role, ... }
            onLogin(data.user)
        } catch (err) {
            setError(err.message || 'Invalid username or password.')
        } finally {
            setLoading(false)
        }
    }

    const isInvalid = !!error

    return (
        <div className="login-page">
            <div className="login-card">
                {/* Logo */}
                <div className="login-logo">
                    <GuitarLogo size={64} className="login-logo-icon" />
                </div>

                {/* Header */}
                <div className="login-header">
                    <h1 className="login-title">
                        Welcome to <span>Tansen Classes</span>
                    </h1>
                    <p className="login-subtitle">Sign in to your account to continue</p>
                </div>

                {/* Form */}
                <form id="login-form" className="login-form" onSubmit={handleSubmit} noValidate>
                    {/* Error banner */}
                    {error && (
                        <div id="login-error-banner" className="login-error" role="alert">
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Username */}
                    <div className="form-group">
                        <label className="form-label" htmlFor="username-input">
                            Username
                        </label>
                        <div className="form-input-wrapper">
                            <input
                                id="username-input"
                                type="text"
                                className={`form-input${isInvalid ? ' input-error' : ''}`}
                                placeholder="Enter your username"
                                value={username}
                                onChange={(e) => { setUsername(e.target.value); setError('') }}
                                autoComplete="username"
                                autoFocus
                                disabled={loading}
                            />
                            <span className="form-input-icon">👤</span>
                        </div>
                    </div>

                    {/* Password */}
                    <div className="form-group">
                        <label className="form-label" htmlFor="password-input">
                            Password
                        </label>
                        <div className="form-input-wrapper">
                            <input
                                id="password-input"
                                type={showPassword ? 'text' : 'password'}
                                className={`form-input${isInvalid ? ' input-error' : ''}`}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setError('') }}
                                autoComplete="current-password"
                                disabled={loading}
                            />
                            <span className="form-input-icon">🔑</span>
                            <button
                                id="toggle-password-btn"
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                tabIndex={-1}
                            >
                                {showPassword ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    {/* Remember me + Forgot */}
                    <div className="form-options">
                        <label className="remember-label" htmlFor="remember-me">
                            <input
                                id="remember-me"
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                disabled={loading}
                            />
                            Remember me
                        </label>
                        <a href="#" className="forgot-link" onClick={(e) => e.preventDefault()}>
                            Forgot password?
                        </a>
                    </div>

                    {/* Submit */}
                    <button
                        id="login-submit-btn"
                        type="submit"
                        className="login-btn"
                        disabled={loading}
                    >
                        <span className="login-btn-content">
                            {loading ? (
                                <>
                                    <span className="spinner" />
                                    Signing in…
                                </>
                            ) : (
                                <>Sign In →</>
                            )}
                        </span>
                    </button>
                </form>

                {/* Footer */}
                <div className="login-footer">
                    Don&apos;t have an account?{' '}
                    <a href="#" onClick={(e) => e.preventDefault()}>
                        Create one free
                    </a>
                </div>

                {/* Demo hint */}
                <div className="demo-hint">
                    🔑 <strong>Admin:</strong> <code>admin</code> / <code>admin123</code>
                    &nbsp;&nbsp;·&nbsp;&nbsp;
                    👤 <strong>User:</strong> <code>demo</code> / <code>password123</code>
                </div>
            </div>
        </div>
    )
}
