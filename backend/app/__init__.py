import os
from flask import Flask, jsonify
from app.config import config_map
from app.extensions import db, migrate, cors


def create_app(config_name: str = None) -> Flask:
    """Application factory."""
    app = Flask(__name__, instance_relative_config=True)

    # ── Load config ──────────────────────────────────────────
    env = config_name or os.getenv("FLASK_ENV", "development")
    app.config.from_object(config_map.get(env, config_map["default"]))

    # ── Initialise extensions ────────────────────────────────
    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGIN"]}})

    # ── Import models so Flask-Migrate can detect them ───────
    with app.app_context():
        from app.models import User, Attendance  # noqa: F401

    # ── Register blueprints ──────────────────────────────────
    from app.routes import auth_bp, users_bp, attendance_bp
    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(attendance_bp)

    # ── Health-check endpoint ────────────────────────────────
    @app.get("/api/health")
    def health():
        try:
            db.session.execute(db.text("SELECT 1"))
            db_ok = True
        except Exception:
            db_ok = False
        return jsonify({"status": "ok", "db": "connected" if db_ok else "error"}), 200 if db_ok else 503

    # ── Generic error handlers ───────────────────────────────
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error."}), 500

    return app
