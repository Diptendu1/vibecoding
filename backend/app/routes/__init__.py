from app.routes.auth import auth_bp
from app.routes.users import users_bp
from app.routes.attendance import attendance_bp

__all__ = ["auth_bp", "users_bp", "attendance_bp"]
