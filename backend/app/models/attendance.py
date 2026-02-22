from app.extensions import db
from datetime import date, datetime, timezone


class Attendance(db.Model):
    """Daily punch-in / punch-out record for a user."""

    __tablename__ = "attendance"
    __table_args__ = (
        # a user can only have one record per calendar day
        db.UniqueConstraint("user_id", "work_date", name="uq_user_date"),
    )

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    work_date  = db.Column(db.Date, nullable=False, index=True)   # YYYY-MM-DD
    entry_time = db.Column(db.Time, nullable=True)                # HH:MM
    exit_time  = db.Column(db.Time, nullable=True)                # HH:MM
    notes      = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # many-to-one
    user = db.relationship("User", back_populates="attendance_records")

    # ── helpers ───────────────────────────────────────────────
    @property
    def hours_worked(self) -> float:
        """Return decimal hours worked, or None if incomplete."""
        if not self.entry_time or not self.exit_time:
            return None
        entry_mins = self.entry_time.hour * 60 + self.entry_time.minute
        exit_mins  = self.exit_time.hour  * 60 + self.exit_time.minute
        diff = exit_mins - entry_mins
        return round(diff / 60, 2) if diff > 0 else None

    def to_dict(self) -> dict:
        return {
            "id":           self.id,
            "user_id":      self.user_id,
            "username":     self.user.username if self.user else None,
            "work_date":    self.work_date.isoformat() if self.work_date else None,
            "entry_time":   self.entry_time.strftime("%H:%M") if self.entry_time else None,
            "exit_time":    self.exit_time.strftime("%H:%M")  if self.exit_time  else None,
            "hours_worked": self.hours_worked,
            "notes":        self.notes,
            "updated_at":   self.updated_at.isoformat() if self.updated_at else None,
        }

    def __repr__(self) -> str:
        return f"<Attendance user_id={self.user_id} date={self.work_date}>"
