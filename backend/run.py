import os
from app import create_app
from app.models import db
from app.models.models import User, Bug
from config import Config

app = create_app(Config)

def seed_demo_data():
    with app.app_context():
        # Check if database tables exist and create them if not
        try:
            db.create_all()
        except Exception as e:
            print(f"Notice during db.create_all: {e}")
            # If MySQL is not running yet, we let user know or allow SQLite fallback
            if "sqlite" not in app.config["SQLALCHEMY_DATABASE_URI"].lower():
                print("Falling back to local SQLite database 'bugtrack_local.db' so app works right out of the box.")
                app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///bugtrack_local.db"
                db.init_app(app)
                db.create_all()

        # Seed initial admin, developer, and reporter if not present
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

            # Create an initial demo bug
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
            print("Database seeded with sample users and bugs successfully.")

if __name__ == "__main__":
    seed_demo_data()
    port = int(os.getenv("PORT", 5000))
    print(f"Starting BugTrack backend server on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
