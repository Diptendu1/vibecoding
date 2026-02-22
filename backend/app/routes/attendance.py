from flask import Blueprint, request, jsonify
from datetime import date, time as time_type
from app.extensions import db
from app.models.attendance import Attendance
from app.models.user import User

attendance_bp = Blueprint("attendance", __name__, url_prefix="/api/attendance")


def _parse_time(value: str):
    """Parse 'HH:MM' string to time object, or return None."""
    if not value:
        return None
    try:
        h, m = value.split(":")
        return time_type(int(h), int(m))
    except Exception:
        return None


def _today_str() -> str:
    return date.today().isoformat()


# ── GET all records for a user ─────────────────────────────────
@attendance_bp.route("/user/<int:user_id>", methods=["GET"])
def get_user_attendance(user_id):
    """
    GET /api/attendance/user/<user_id>?month=2026-02
    Returns all records for the user (optionally filtered by month).
    """
    db.get_or_404(User, user_id)    # 404 if user not found
    month = request.args.get("month")  # optional "YYYY-MM"

    query = Attendance.query.filter_by(user_id=user_id).order_by(Attendance.work_date.desc())

    if month:
        try:
            y, m = month.split("-")
            from sqlalchemy import extract
            query = query.filter(
                extract("year",  Attendance.work_date) == int(y),
                extract("month", Attendance.work_date) == int(m),
            )
        except Exception:
            pass

    records = query.all()
    return jsonify([r.to_dict() for r in records]), 200


# ── GET all records (admin) ────────────────────────────────────
@attendance_bp.route("/all", methods=["GET"])
def get_all_attendance():
    """
    GET /api/attendance/all?month=2026-02
    Returns records for every user (for admin view).
    """
    month = request.args.get("month")
    query = Attendance.query.order_by(Attendance.work_date.desc())

    if month:
        try:
            y, m = month.split("-")
            from sqlalchemy import extract
            query = query.filter(
                extract("year",  Attendance.work_date) == int(y),
                extract("month", Attendance.work_date) == int(m),
            )
        except Exception:
            pass

    records = query.all()
    return jsonify([r.to_dict() for r in records]), 200


# ── Punch-in for today ─────────────────────────────────────────
@attendance_bp.route("/punch-in", methods=["POST"])
def punch_in():
    """
    POST /api/attendance/punch-in
    Body: { "user_id": 1 }
    Sets entry_time to current server time for today.
    """
    data    = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    if not user_id:
        return jsonify({"error": "user_id is required."}), 400

    db.get_or_404(User, user_id)
    today = date.today()
    from datetime import datetime, timezone
    now_time = datetime.now().strftime("%H:%M")

    record = Attendance.query.filter_by(user_id=user_id, work_date=today).first()
    if record and record.entry_time:
        return jsonify({"error": "Already punched in today.", "record": record.to_dict()}), 409

    if not record:
        record = Attendance(user_id=user_id, work_date=today)
        db.session.add(record)

    record.entry_time = _parse_time(now_time)
    db.session.commit()
    return jsonify({"message": f"Punched in at {now_time}.", "record": record.to_dict()}), 200


# ── Punch-out for today ────────────────────────────────────────
@attendance_bp.route("/punch-out", methods=["POST"])
def punch_out():
    """
    POST /api/attendance/punch-out
    Body: { "user_id": 1 }
    """
    data    = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    if not user_id:
        return jsonify({"error": "user_id is required."}), 400

    db.get_or_404(User, user_id)
    today = date.today()
    from datetime import datetime
    now_time = datetime.now().strftime("%H:%M")

    record = Attendance.query.filter_by(user_id=user_id, work_date=today).first()
    if not record or not record.entry_time:
        return jsonify({"error": "Must punch in before punching out."}), 400
    if record.exit_time:
        return jsonify({"error": "Already punched out today.", "record": record.to_dict()}), 409

    record.exit_time = _parse_time(now_time)
    db.session.commit()
    return jsonify({"message": f"Punched out at {now_time}.", "record": record.to_dict()}), 200


# ── Create / update a specific day's record ────────────────────
@attendance_bp.route("/", methods=["POST"])
def upsert_attendance():
    """
    POST /api/attendance/
    Body: { "user_id": 1, "work_date": "2026-02-21",
            "entry_time": "09:00", "exit_time": "17:30", "notes": "..." }

    Only today's record can be created/updated (no backdating).
    """
    data       = request.get_json(silent=True) or {}
    user_id    = data.get("user_id")
    work_date_str = data.get("work_date") or _today_str()

    if not user_id:
        return jsonify({"error": "user_id is required."}), 400

    # Enforce no backdating
    if work_date_str < _today_str():
        return jsonify({"error": "Backdated entries are not allowed."}), 403

    db.get_or_404(User, user_id)

    try:
        work_date = date.fromisoformat(work_date_str)
    except ValueError:
        return jsonify({"error": "Invalid work_date format. Use YYYY-MM-DD."}), 400

    record = Attendance.query.filter_by(user_id=user_id, work_date=work_date).first()
    if not record:
        record = Attendance(user_id=user_id, work_date=work_date)
        db.session.add(record)

    if "entry_time" in data:
        record.entry_time = _parse_time(data["entry_time"])
    if "exit_time" in data:
        record.exit_time  = _parse_time(data["exit_time"])
    if "notes" in data:
        record.notes = data["notes"]

    db.session.commit()
    return jsonify({"record": record.to_dict(), "message": "Saved."}), 200


# ── Delete today's record ──────────────────────────────────────
@attendance_bp.route("/<int:record_id>", methods=["DELETE"])
def delete_attendance(record_id):
    """DELETE /api/attendance/<id> — only today's record."""
    record = db.get_or_404(Attendance, record_id)
    if record.work_date < date.today():
        return jsonify({"error": "Cannot delete a past record."}), 403
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Record deleted."}), 200


# ── Summary stats for a user in a month ───────────────────────
@attendance_bp.route("/summary/<int:user_id>", methods=["GET"])
def summary(user_id):
    """
    GET /api/attendance/summary/<user_id>?month=2026-02
    Returns punch count, total hours, and absent-day count for the month.
    """
    db.get_or_404(User, user_id)
    month = request.args.get("month", date.today().strftime("%Y-%m"))

    try:
        y, m = month.split("-")
        year, mon = int(y), int(m)
    except Exception:
        return jsonify({"error": "Invalid month format. Use YYYY-MM."}), 400

    from sqlalchemy import extract
    records = Attendance.query.filter(
        Attendance.user_id == user_id,
        extract("year",  Attendance.work_date) == year,
        extract("month", Attendance.work_date) == mon,
        Attendance.entry_time.isnot(None),
    ).all()

    import calendar
    today = date.today()
    last_day = min(today.day, calendar.monthrange(year, mon)[1]) if (year == today.year and mon == today.month) else calendar.monthrange(year, mon)[1]

    working_days = sum(
        1 for d in range(1, last_day + 1)
        if date(year, mon, d).weekday() != 6   # exclude Sunday
    )

    total_hours = sum(r.hours_worked or 0 for r in records)
    punched_days = len(records)
    absent_days  = max(0, working_days - punched_days)

    return jsonify({
        "user_id":      user_id,
        "month":        month,
        "working_days": working_days,
        "punched_days": punched_days,
        "absent_days":  absent_days,
        "total_hours":  round(total_hours, 2),
    }), 200
