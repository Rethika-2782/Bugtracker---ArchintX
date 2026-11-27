from flask import Blueprint, jsonify, request
from app.models.models import Bug, User
from app.services.auth_service import jwt_required

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")

@dashboard_bp.route("/stats", methods=["GET"])
@jwt_required
def get_stats():
    user = request.current_user

    # Query scope based on role
    query = Bug.query
    if user.role == "reporter":
        query = query.filter_by(reporter_id=user.user_id)
    elif user.role == "developer":
        query = query.filter_by(assigned_developer_id=user.user_id)

    total_bugs = query.count()
    open_bugs = query.filter_by(status="OPEN").count()
    in_progress_bugs = query.filter_by(status="IN PROGRESS").count()
    resolved_bugs = query.filter_by(status="RESOLVED").count()
    closed_bugs = query.filter_by(status="CLOSED").count()

    # Severity distribution
    critical_bugs = query.filter_by(severity="Critical").count()
    high_bugs = query.filter_by(severity="High").count()
    medium_bugs = query.filter_by(severity="Medium").count()
    low_bugs = query.filter_by(severity="Low").count()

    # Recent bug reports
    recent_bugs = query.order_by(Bug.created_at.desc()).limit(5).all()

    # User counts if admin
    total_users = User.query.count() if user.role == "admin" else None
    developers_count = User.query.filter_by(role="developer").count() if user.role == "admin" else None

    return jsonify({
        "stats": {
            "total_bugs": total_bugs,
            "open_bugs": open_bugs,
            "in_progress_bugs": in_progress_bugs,
            "resolved_bugs": resolved_bugs,
            "closed_bugs": closed_bugs,
            "by_severity": {
                "Critical": critical_bugs,
                "High": high_bugs,
                "Medium": medium_bugs,
                "Low": low_bugs
            },
            "total_users": total_users,
            "developers_count": developers_count
        },
        "recent_bugs": [b.to_dict() for b in recent_bugs]
    }), 200
