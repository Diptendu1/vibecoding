"""
seed.py -- Populate the database with default users.

Usage:
    python seed.py
"""

from app import create_app
from app.extensions import db
from app.models.user import User

SEED_USERS = [
    {"username": "admin", "password": "admin123",   "role": "admin"},
    {"username": "demo",  "password": "password123", "role": "user"},
]


def seed():
    app = create_app()
    with app.app_context():
        db.create_all()   # ensure tables exist

        created = 0
        for data in SEED_USERS:
            if User.query.filter_by(username=data["username"]).first():
                print(f"  [SKIP] User '{data['username']}' already exists.")
                continue
            user = User(username=data["username"], role=data["role"])
            user.set_password(data["password"])
            db.session.add(user)
            created += 1
            print(f"  [OK] Created {data['role']} '{data['username']}'")

        db.session.commit()
        print(f"\nSeeding complete. {created} user(s) added.")


if __name__ == "__main__":
    seed()
