from app.extensions import db
from datetime import datetime, timezone
import werkzeug.security as ws


class User(db.Model):
    """Represents a Tansen Classes user (student / admin)."""

    __tablename__ = "users"

    id         = db.Column(db.Integer, primary_key=True)
    username   = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role       = db.Column(db.String(20), nullable=False, default="user")   # "user" | "admin"
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    is_active  = db.Column(db.Boolean, default=True, nullable=False)

    # one-to-many: a user has many attendance records
    attendance_records = db.relationship(
        "Attendance", back_populates="user", cascade="all, delete-orphan", lazy="dynamic"
    )

    # ── password helpers ──────────────────────────────────────
    def set_password(self, raw_password: str) -> None:
        self.password_hash = ws.generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return ws.check_password_hash(self.password_hash, raw_password)

    # ── serialisation ─────────────────────────────────────────
    def to_dict(self, include_private: bool = False) -> dict:
        data = {
            "id":         self.id,
            "username":   self.username,
            "role":       self.role,
            "is_active":  self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        return data

    def __repr__(self) -> str:
        return f"<User {self.username!r} role={self.role!r}>"
