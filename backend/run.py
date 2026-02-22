"""
Entry point for the Tansen Classes Flask backend.

Run (development):
    python run.py

Or with Flask CLI:
    flask --app run:app run --debug
"""

from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
