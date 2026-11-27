import pytest
from app import create_app
from app.models import db
from app.models.models import User, Bug
from config import TestConfig

@pytest.fixture
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def auth_tokens(client):
    # Register Admin
    res_admin = client.post("/api/auth/register", json={
        "name": "Admin User",
        "email": "admin_test@test.com",
        "password": "Password123!",
        "role": "admin"
    })
    admin_token = res_admin.get_json()["token"]
    admin_id = res_admin.get_json()["user"]["user_id"]

    # Register Developer
    res_dev = client.post("/api/auth/register", json={
        "name": "Dev User",
        "email": "dev_test@test.com",
        "password": "Password123!",
        "role": "developer"
    })
    dev_token = res_dev.get_json()["token"]
    dev_id = res_dev.get_json()["user"]["user_id"]

    # Register Reporter
    res_rep = client.post("/api/auth/register", json={
        "name": "Reporter User",
        "email": "reporter_test@test.com",
        "password": "Password123!",
        "role": "reporter"
    })
    rep_token = res_rep.get_json()["token"]
    rep_id = res_rep.get_json()["user"]["user_id"]

    return {
        "admin": {"token": admin_token, "user_id": admin_id},
        "developer": {"token": dev_token, "user_id": dev_id},
        "reporter": {"token": rep_token, "user_id": rep_id}
    }

# 1. Test Successful registration
def test_successful_registration(client):
    res = client.post("/api/auth/register", json={
        "name": "New Tester",
        "email": "newtester@bugtrack.com",
        "password": "SecurePassword123",
        "role": "reporter"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert "token" in data
    assert data["user"]["email"] == "newtester@bugtrack.com"
    assert data["user"]["role"] == "reporter"

# 2. Test Duplicate email registration
def test_duplicate_email_registration(client, auth_tokens):
    res = client.post("/api/auth/register", json={
        "name": "Duplicate Tester",
        "email": "admin_test@test.com",
        "password": "Password123!",
        "role": "reporter"
    })
    assert res.status_code == 409
    assert "already exists" in res.get_json()["error"]

# 3. Test Successful login
def test_successful_login(client, auth_tokens):
    res = client.post("/api/auth/login", json={
        "email": "admin_test@test.com",
        "password": "Password123!"
    })
    assert res.status_code == 200
    data = res.get_json()
    assert "token" in data
    assert data["user"]["email"] == "admin_test@test.com"

# 4. Test Invalid login
def test_invalid_login(client, auth_tokens):
    res = client.post("/api/auth/login", json={
        "email": "admin_test@test.com",
        "password": "WrongPassword999"
    })
    assert res.status_code == 401
    assert "Invalid email or password" in res.get_json()["error"]

# 5. Test Bug creation
def test_bug_creation(client, auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    res = client.post("/api/bugs", headers=headers, json={
        "title": "Broken Session in Checkout",
        "description": "Session drops when checkout button is clicked.",
        "category": "Backend",
        "severity": "High"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data["bug"]["title"] == "Broken Session in Checkout"
    assert data["bug"]["status"] == "OPEN"
    assert data["bug"]["severity"] == "High"

# 6. Test Viewing bugs
def test_viewing_bugs(client, auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    # Create bug first
    client.post("/api/bugs", headers=headers, json={
        "title": "Visual defect on navbar",
        "description": "Margin offset is 5px too wide.",
        "category": "UI/UX",
        "severity": "Low"
    })
    res = client.get("/api/bugs", headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert len(data["bugs"]) >= 1

# 7. Test Bug assignment (Admin assigns bug to developer)
def test_bug_assignment(client, auth_tokens):
    # Reporter creates bug
    rep_headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    create_res = client.post("/api/bugs", headers=rep_headers, json={
        "title": "Database connection timeout",
        "description": "Connection pool drops after 60s idle.",
        "category": "Database",
        "severity": "Critical"
    })
    bug_id = create_res.get_json()["bug"]["bug_id"]

    # Admin assigns to developer
    admin_headers = {"Authorization": f"Bearer {auth_tokens['admin']['token']}"}
    dev_id = auth_tokens["developer"]["user_id"]
    assign_res = client.post(f"/api/bugs/{bug_id}/assign", headers=admin_headers, json={
        "developer_id": dev_id
    })
    assert assign_res.status_code == 200
    assert assign_res.get_json()["bug"]["assigned_developer_id"] == dev_id

# 8. Test Unauthorized access (Reporter attempting Admin operation)
def test_unauthorized_access(client, auth_tokens):
    # Reporter attempts to assign bug
    rep_headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    res = client.post("/api/bugs/1/assign", headers=rep_headers, json={"developer_id": 2})
    assert res.status_code == 403
    assert "Permission denied" in res.get_json()["error"]

# 9. Test Bug status update workflow (OPEN -> IN PROGRESS -> RESOLVED -> CLOSED)
def test_bug_status_update_workflow(client, auth_tokens):
    rep_headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    create_res = client.post("/api/bugs", headers=rep_headers, json={
        "title": "Memory leak on heavy data export",
        "description": "Exporting 50k records crashes the worker.",
        "category": "Performance",
        "severity": "Critical"
    })
    bug_id = create_res.get_json()["bug"]["bug_id"]

    # Admin assigns to dev
    admin_headers = {"Authorization": f"Bearer {auth_tokens['admin']['token']}"}
    client.post(f"/api/bugs/{bug_id}/assign", headers=admin_headers, json={
        "developer_id": auth_tokens["developer"]["user_id"]
    })

    # Dev moves to IN PROGRESS
    dev_headers = {"Authorization": f"Bearer {auth_tokens['developer']['token']}"}
    res_progress = client.put(f"/api/bugs/{bug_id}", headers=dev_headers, json={
        "status": "IN PROGRESS"
    })
    assert res_progress.status_code == 200
    assert res_progress.get_json()["bug"]["status"] == "IN PROGRESS"

    # Dev marks as RESOLVED with resolution notes
    res_resolved = client.put(f"/api/bugs/{bug_id}", headers=dev_headers, json={
        "status": "RESOLVED",
        "resolution_notes": "Implemented cursor-based batching to avoid RAM exhaustion."
    })
    assert res_resolved.status_code == 200
    assert res_resolved.get_json()["bug"]["status"] == "RESOLVED"

    # Admin marks as CLOSED
    res_closed = client.put(f"/api/bugs/{bug_id}", headers=admin_headers, json={
        "status": "CLOSED"
    })
    assert res_closed.status_code == 200
    assert res_closed.get_json()["bug"]["status"] == "CLOSED"

# 10. Test Comment creation
def test_comment_creation(client, auth_tokens):
    rep_headers = {"Authorization": f"Bearer {auth_tokens['reporter']['token']}"}
    create_res = client.post("/api/bugs", headers=rep_headers, json={
        "title": "Bug for comment testing",
        "description": "Testing comments API endpoint.",
        "category": "General",
        "severity": "Low"
    })
    bug_id = create_res.get_json()["bug"]["bug_id"]

    res_comment = client.post(f"/api/bugs/{bug_id}/comments", headers=rep_headers, json={
        "comment_text": "Investigating logs in staging environment."
    })
    assert res_comment.status_code == 201
    assert res_comment.get_json()["comment"]["comment_text"] == "Investigating logs in staging environment."
