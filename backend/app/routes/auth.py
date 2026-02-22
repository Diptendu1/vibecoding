from flask import Blueprint, request, jsonify
from app.extensions import db
from app.models.user import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    POST /api/auth/login
    Body: { "username": "...", "password": "..." }
    Returns: { "user": { id, username, role }, "message": "..." }
    """
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password  = data.get("password") or ""

    if not username or not password:
        return jsonify({"error": "Username and password are required."}), 400

    user = User.query.filter_by(username=username, is_active=True).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid username or password."}), 401

    return jsonify({"user": user.to_dict(), "message": "Login successful."}), 200


@auth_bp.route("/change-password", methods=["PUT"])
def change_password():
    """
    PUT /api/auth/change-password
    Body: { "username": "...", "old_password": "...", "new_password": "..." }
    """
    data        = request.get_json(silent=True) or {}
    username    = (data.get("username") or "").strip()
    old_pw      = data.get("old_password") or ""
    new_pw      = data.get("new_password") or ""

    if len(new_pw) < 6:
        return jsonify({"error": "New password must be at least 6 characters."}), 400

    user = User.query.filter_by(username=username).first()
    if not user or not user.check_password(old_pw):
        return jsonify({"error": "Invalid credentials."}), 401

    user.set_password(new_pw)
    db.session.commit()
    return jsonify({"message": "Password updated successfully."}), 200
