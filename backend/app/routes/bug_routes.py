import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from werkzeug.utils import secure_filename
from app.models import db
from app.models.models import Bug, BugAssignment, Comment, ActivityLog, User
from app.services.auth_service import jwt_required, roles_required

bug_bp = Blueprint("bugs", __name__, url_prefix="/api/bugs")

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@bug_bp.route("", methods=["POST"])
@jwt_required
@roles_required("reporter", "admin")
def create_bug():
    # Accepts form-data or JSON
    if request.is_json:
        data = request.get_json() or {}
        title = data.get("title", "").strip()
        description = data.get("description", "").strip()
        category = data.get("category", "").strip()
        severity = data.get("severity", "Medium").strip()
        screenshot_path = None
    else:
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        category = request.form.get("category", "").strip()
        severity = request.form.get("severity", "Medium").strip()
        screenshot_path = None
        
        if "screenshot" in request.files:
            file = request.files["screenshot"]
            if file and file.filename != "" and allowed_file(file.filename):
                ext = file.filename.rsplit(".", 1)[1].lower()
                unique_name = f"{uuid.uuid4().hex}.{ext}"
                os.makedirs(current_app.config["UPLOAD_FOLDER"], exist_ok=True)
                file.save(os.path.join(current_app.config["UPLOAD_FOLDER"], unique_name))
                screenshot_path = f"/api/bugs/uploads/{unique_name}"

    if not title or not description or not category or not severity:
        return jsonify({"error": "Title, description, category, and severity are required"}), 400

    if severity not in ["Low", "Medium", "High", "Critical"]:
        return jsonify({"error": "Severity must be Low, Medium, High, or Critical"}), 400

    new_bug = Bug(
        title=title,
        description=description,
        category=category,
        severity=severity,
        status="OPEN",
        reporter_id=request.current_user.user_id,
        screenshot_path=screenshot_path
    )
    db.session.add(new_bug)
    db.session.flush()

    # Log activity
    log = ActivityLog(
        bug_id=new_bug.bug_id,
        user_id=request.current_user.user_id,
        action="Created Bug",
        old_value=None,
        new_value=f"Status: OPEN, Severity: {severity}"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        "message": "Bug reported successfully",
        "bug": new_bug.to_dict()
    }), 201

@bug_bp.route("/uploads/<filename>", methods=["GET"])
def get_uploaded_file(filename):
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename)

@bug_bp.route("", methods=["GET"])
@jwt_required
def get_bugs():
    user = request.current_user
    query = Bug.query

    # Role-based filtering defaults
    # Reporter: views their reported bugs (or can view all if requested, but requirements say: 'View bugs reported by them')
    # Developer: 'View bugs assigned to them'
    # Admin: 'View all reported bugs'
    status_filter = request.args.get("status")
    severity_filter = request.args.get("severity")
    category_filter = request.args.get("category")
    search_filter = request.args.get("search")
    all_bugs_flag = request.args.get("all", "false").lower() == "true"

    if user.role == "reporter" and not all_bugs_flag:
        query = query.filter_by(reporter_id=user.user_id)
    elif user.role == "developer" and not all_bugs_flag:
        query = query.filter_by(assigned_developer_id=user.user_id)

    if status_filter:
        query = query.filter_by(status=status_filter.upper())
    if severity_filter:
        query = query.filter_by(severity=severity_filter)
    if category_filter:
        query = query.filter_by(category=category_filter)
    if search_filter:
        like_expr = f"%{search_filter}%"
        query = query.filter(Bug.title.ilike(like_expr) | Bug.description.ilike(like_expr))

    bugs = query.order_by(Bug.created_at.desc()).all()
    return jsonify({"bugs": [b.to_dict() for b in bugs]}), 200

@bug_bp.route("/<int:bug_id>", methods=["GET"])
@jwt_required
def get_bug_details(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    user = request.current_user

    # Reporter can view if they reported it (or admin), Developer if assigned (or admin)
    if user.role == "reporter" and bug.reporter_id != user.user_id:
        return jsonify({"error": "Unauthorized to view this bug"}), 403
    if user.role == "developer" and bug.assigned_developer_id != user.user_id and user.role != "admin":
        # Allow read if assigned or admin
        pass

    comments = [c.to_dict() for c in bug.comments]
    activities = [a.to_dict() for a in bug.activity_logs]
    assignments = [asgn.to_dict() for asgn in bug.assignments]

    data = bug.to_dict()
    data["comments"] = comments
    data["activity_history"] = activities
    data["assignment_history"] = assignments

    return jsonify({"bug": data}), 200

@bug_bp.route("/<int:bug_id>", methods=["PUT"])
@jwt_required
def update_bug(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    user = request.current_user
    data = request.get_json() or {}

    old_status = bug.status
    new_status = data.get("status")
    resolution_notes = data.get("resolution_notes")

    # Workflow logic: OPEN -> IN PROGRESS -> RESOLVED -> CLOSED
    # Developer: Move to 'IN PROGRESS', Mark as 'RESOLVED', add resolution notes
    # Admin: Verify resolved bugs, mark as 'CLOSED'
    if new_status and new_status != old_status:
        new_status = new_status.upper()
        if user.role == "developer":
            if bug.assigned_developer_id != user.user_id:
                return jsonify({"error": "Only the assigned developer can update this bug status"}), 403
            
            # Developer valid transitions
            if old_status == "OPEN" and new_status == "IN PROGRESS":
                pass
            elif old_status == "IN PROGRESS" and new_status == "RESOLVED":
                pass
            else:
                return jsonify({
                    "error": f"Developer can only move OPEN -> IN PROGRESS or IN PROGRESS -> RESOLVED. Cannot move {old_status} -> {new_status}"
                }), 400

        elif user.role == "admin":
            # Admin can close resolved bug, or re-open/admin-manage
            if old_status == "RESOLVED" and new_status == "CLOSED":
                pass
            elif new_status in ["OPEN", "IN PROGRESS", "RESOLVED", "CLOSED"]:
                pass
            else:
                return jsonify({"error": f"Invalid status transition for Admin: {new_status}"}), 400
        else:
            return jsonify({"error": "Reporters are not authorized to change bug status"}), 403

        bug.status = new_status
        log = ActivityLog(
            bug_id=bug.bug_id,
            user_id=user.user_id,
            action="Status Changed",
            old_value=old_status,
            new_value=new_status
        )
        db.session.add(log)

    # Resolution notes handling (if developer fixed and added notes)
    if resolution_notes:
        comment = Comment(
            bug_id=bug.bug_id,
            user_id=user.user_id,
            comment_text=f"[Resolution Note]: {resolution_notes}"
        )
        db.session.add(comment)
        log_res = ActivityLog(
            bug_id=bug.bug_id,
            user_id=user.user_id,
            action="Added Resolution Notes",
            old_value=None,
            new_value=resolution_notes[:100]
        )
        db.session.add(log_res)

    # Update other optional fields if Admin
    if user.role == "admin":
        if "severity" in data and data["severity"] in ["Low", "Medium", "High", "Critical"]:
            if bug.severity != data["severity"]:
                log = ActivityLog(
                    bug_id=bug.bug_id,
                    user_id=user.user_id,
                    action="Severity Changed",
                    old_value=bug.severity,
                    new_value=data["severity"]
                )
                db.session.add(log)
                bug.severity = data["severity"]

    db.session.commit()
    return jsonify({
        "message": "Bug updated successfully",
        "bug": bug.to_dict()
    }), 200

@bug_bp.route("/<int:bug_id>", methods=["DELETE"])
@jwt_required
@roles_required("admin")
def delete_bug(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    db.session.delete(bug)
    db.session.commit()
    return jsonify({"message": f"Bug #{bug_id} deleted successfully"}), 200

@bug_bp.route("/<int:bug_id>/assign", methods=["POST"])
@jwt_required
@roles_required("admin")
def assign_bug(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    data = request.get_json() or {}
    developer_id = data.get("developer_id")

    if not developer_id:
        return jsonify({"error": "developer_id is required"}), 400

    developer = User.query.get(developer_id)
    if not developer or developer.role != "developer":
        return jsonify({"error": "User is not a valid developer"}), 400

    old_dev_id = bug.assigned_developer_id
    bug.assigned_developer_id = developer.user_id

    assignment = BugAssignment(
        bug_id=bug.bug_id,
        developer_id=developer.user_id,
        assigned_by=request.current_user.user_id
    )
    db.session.add(assignment)

    log = ActivityLog(
        bug_id=bug.bug_id,
        user_id=request.current_user.user_id,
        action="Assigned Developer",
        old_value=str(old_dev_id) if old_dev_id else "Unassigned",
        new_value=f"{developer.name} (#{developer.user_id})"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        "message": f"Bug #{bug.bug_id} assigned to developer {developer.name}",
        "bug": bug.to_dict()
    }), 200

@bug_bp.route("/<int:bug_id>/comments", methods=["GET"])
@jwt_required
def get_comments(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    comments = [c.to_dict() for c in bug.comments]
    return jsonify({"comments": comments}), 200

@bug_bp.route("/<int:bug_id>/comments", methods=["POST"])
@jwt_required
def add_comment(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    data = request.get_json() or {}
    text = data.get("comment_text", "").strip()

    if not text:
        return jsonify({"error": "Comment text cannot be empty"}), 400

    new_comment = Comment(
        bug_id=bug.bug_id,
        user_id=request.current_user.user_id,
        comment_text=text
    )
    db.session.add(new_comment)

    log = ActivityLog(
        bug_id=bug.bug_id,
        user_id=request.current_user.user_id,
        action="Added Comment",
        old_value=None,
        new_value=text[:60] + ("..." if len(text) > 60 else "")
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        "message": "Comment added successfully",
        "comment": new_comment.to_dict()
    }), 201
