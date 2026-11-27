from flask import Blueprint, request, jsonify
from app.models import db
from app.models.models import User
from app.services.auth_service import jwt_required, roles_required

user_bp = Blueprint("users", __name__, url_prefix="/api/users")

@user_bp.route("/profile", methods=["GET"])
@jwt_required
def get_profile():
    return jsonify({"user": request.current_user.to_dict()}), 200

@user_bp.route("", methods=["GET"])
@jwt_required
def get_all_users():
    # Admin can view all users, developers can see list for assignment info
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]}), 200

@user_bp.route("/<int:user_id>", methods=["PUT"])
@jwt_required
@roles_required("admin")
def update_user_role(user_id):
    user = User.query.get_or_404(user_id)
    data = request.get_json() or {}
    new_role = data.get("role", "").strip().lower()

    if new_role not in ["reporter", "developer", "admin"]:
        return jsonify({"error": "Invalid role. Must be reporter, developer, or admin"}), 400

    user.role = new_role
    db.session.commit()
    return jsonify({
        "message": f"User {user.name} role updated to {new_role}",
        "user": user.to_dict()
    }), 200
