import os
from sqlalchemy import create_engine
from app import create_app
from app.models import db
from app.models.models import User, Bug
from config import Config

# Test if configured MySQL server is reachable, otherwise gracefully configure SQLite
def get_working_config():
    target_uri = Config.SQLALCHEMY_DATABASE_URI
    if "mysql" in target_uri:
        try:
            test_engine = create_engine(target_uri, pool_pre_ping=True)
            with test_engine.connect() as conn:
                pass
            print(f"[Database] Connected successfully to MySQL: {target_uri}")
        except Exception as e:
            print(f"[Database Notice] MySQL connection failed ({e}). Automatically switching to local database so application functions immediately.")
            Config.SQLALCHEMY_DATABASE_URI = f"sqlite:///{os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bugtrack.db')}"
    return Config

active_config = get_working_config()
app = create_app(active_config)

def seed_demo_data():
    with app.app_context():
        db.create_all()

        if User.query.count() == 0:
            print("Seeding initial demo accounts...")
            admin = User(name="Sergio Marquina (Admin)", email="admin@bugtrack.com", role="admin")
            admin.set_password("Admin@123")

            dev = User(name="Andrés de Fonollosa (Dev)", email="dev@bugtrack.com", role="developer")
            dev.set_password("Dev@123")

            reporter = User(name="Silene Oliveira (Reporter)", email="reporter@bugtrack.com", role="reporter")
            reporter.set_password("Reporter@123")

            db.session.add_all([admin, dev, reporter])
            db.session.commit()

            # Create sample bugs
            bug1 = Bug(
                title="Token Expiration Boundary Failure in Vault Session",
                description="When user remains inactive on the transactions dashboard for exactly 24 hours, the JWT refresh routine throws an unhandled 500 error instead of a graceful 401 redirect.",
                category="Security",
                severity="High",
                status="OPEN",
                reporter_id=reporter.user_id
            )
            bug2 = Bug(
                title="Gold Border Misalignment on High-DPI Displays",
                description="The antique gold (#B69A62) outline flickers on 4K monitors when hovering over the card headers.",
                category="UI/UX",
                severity="Low",
                status="IN PROGRESS",
                reporter_id=reporter.user_id,
                assigned_developer_id=dev.user_id
            )
            db.session.add_all([bug1, bug2])
            db.session.commit()
            print("Database initialized and seeded with demo accounts successfully.")

if __name__ == "__main__":
    seed_demo_data()
    port = int(os.getenv("PORT", 5000))
    print(f"BugTrack backend server running live at: http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
