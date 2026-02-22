/**
 * GuitarLogo — scalable SVG guitar icon.
 * Props:
 *   size   (number, default 32) — width & height in px
 *   className (string)          — extra CSS class
 */
export default function GuitarLogo({ size = 32, className = '' }) {
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Tansen Classes guitar logo"
        >
            <defs>
                <linearGradient id="guitar-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#7c6ee8" />
                    <stop offset="1" stopColor="#38bdf8" />
                </linearGradient>
                <linearGradient id="guitar-body" x1="10" y1="30" x2="54" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#a48bf5" />
                    <stop offset="1" stopColor="#38bdf8" />
                </linearGradient>
            </defs>

            {/* ── Guitar body (lower bout) ── */}
            <ellipse cx="32" cy="48" rx="16" ry="13" fill="url(#guitar-body)" opacity="0.95" />

            {/* ── Guitar body (upper bout) ── */}
            <ellipse cx="32" cy="33" rx="11" ry="9" fill="url(#guitar-body)" opacity="0.9" />

            {/* ── Waist cutout ── */}
            <rect x="23" y="38" width="18" height="6" fill="url(#guitar-grad)" opacity="0.75" />

            {/* ── Sound hole ── */}
            <circle cx="32" cy="47" r="5" fill="rgba(13,15,26,0.55)" />
            <circle cx="32" cy="47" r="3.2" stroke="rgba(255,255,255,0.15)" strokeWidth="1" fill="none" />

            {/* ── Neck ── */}
            <rect x="29.5" y="10" width="5" height="25" rx="2.5" fill="url(#guitar-grad)" opacity="0.9" />

            {/* ── Headstock ── */}
            <rect x="27" y="4" width="10" height="9" rx="3" fill="url(#guitar-grad)" />

            {/* ── Tuning pegs (left side) ── */}
            <circle cx="25" cy="6" r="2" fill="#a48bf5" />
            <circle cx="25" cy="10" r="2" fill="#a48bf5" />

            {/* ── Tuning pegs (right side) ── */}
            <circle cx="39" cy="6" r="2" fill="#38bdf8" />
            <circle cx="39" cy="10" r="2" fill="#38bdf8" />

            {/* ── Nut ── */}
            <rect x="28" y="13" width="8" height="1.5" rx="0.75" fill="rgba(255,255,255,0.5)" />

            {/* ── Fret marker ── */}
            <rect x="28" y="20" width="8" height="1" rx="0.5" fill="rgba(255,255,255,0.2)" />
            <rect x="28" y="26" width="8" height="1" rx="0.5" fill="rgba(255,255,255,0.2)" />

            {/* ── Strings (6) ── */}
            {[0, 1, 2, 3, 4, 5].map(i => (
                <line
                    key={i}
                    x1={30 + i * 0.8}
                    y1="14"
                    x2={30 + i * 0.8}
                    y2="52"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.5"
                />
            ))}

            {/* ── Bridge ── */}
            <rect x="26" y="52" width="12" height="2.5" rx="1.25" fill="rgba(255,255,255,0.35)" />
        </svg>
    )
}
