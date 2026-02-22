from flask import Blueprint, request, jsonify
from app.extensions import db
from app.models.user import User

users_bp = Blueprint("users", __name__, url_prefix="/api/users")


@users_bp.route("/", methods=["GET"])
def list_users():
    """GET /api/users/ — list all non-admin users."""
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify([u.to_dict() for u in users]), 200


@users_bp.route("/<int:user_id>", methods=["GET"])
def get_user(user_id):
    """GET /api/users/<id>"""
    user = db.get_or_404(User, user_id)
    return jsonify(user.to_dict()), 200


@users_bp.route("/", methods=["POST"])
def create_user():
    """
    POST /api/users/
    Body: { "username": "...", "password": "...", "role": "user"|"admin" }
    """
    data     = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password  = data.get("password") or ""
    role      = data.get("role", "user")

    if not username or not password:
        return jsonify({"error": "Username and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role not in ("user", "admin"):
        return jsonify({"error": "Role must be 'user' or 'admin'."}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Username already exists."}), 409

    user = User(username=username, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "User created."}), 201


@users_bp.route("/<int:user_id>", methods=["PUT"])
def update_user(user_id):
    """
    PUT /api/users/<id>
    Body: { "role": "...", "is_active": true/false }
    """
    user = db.get_or_404(User, user_id)
    data = request.get_json(silent=True) or {}

    if "role" in data and data["role"] in ("user", "admin"):
        user.role = data["role"]
    if "is_active" in data:
        user.is_active = bool(data["is_active"])

    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "User updated."}), 200


@users_bp.route("/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    """DELETE /api/users/<id>"""
    user = db.get_or_404(User, user_id)
    if user.role == "admin":
        return jsonify({"error": "Cannot delete the admin account."}), 403
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": f"User '{user.username}' deleted."}), 200
