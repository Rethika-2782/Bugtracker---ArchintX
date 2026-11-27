from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app.models import db

class User(db.Model):
    __tablename__ = "users"

    user_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="reporter")  # reporter, developer, admin
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    reported_bugs = db.relationship("Bug", foreign_keys="Bug.reporter_id", backref="reporter", lazy=True)
    assigned_bugs = db.relationship("Bug", foreign_keys="Bug.assigned_developer_id", backref="assigned_developer", lazy=True)
    comments = db.relationship("Comment", backref="author", lazy=True)
    activity_logs = db.relationship("ActivityLog", backref="user", lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "user_id": self.user_id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class Bug(db.Model):
    __tablename__ = "bugs"

    bug_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    severity = db.Column(db.String(20), nullable=False)  # Low, Medium, High, Critical
    status = db.Column(db.String(20), nullable=False, default="OPEN")  # OPEN, IN PROGRESS, RESOLVED, CLOSED
    reporter_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)
    assigned_developer_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=True)
    screenshot_path = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    assignments = db.relationship("BugAssignment", backref="bug", cascade="all, delete-orphan", lazy=True)
    comments = db.relationship("Comment", backref="bug", cascade="all, delete-orphan", order_by="Comment.created_at.asc()", lazy=True)
    activity_logs = db.relationship("ActivityLog", backref="bug", cascade="all, delete-orphan", order_by="ActivityLog.created_at.desc()", lazy=True)

    def to_dict(self):
        return {
            "bug_id": self.bug_id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "severity": self.severity,
            "status": self.status,
            "reporter_id": self.reporter_id,
            "reporter_name": self.reporter.name if self.reporter else None,
            "reporter_email": self.reporter.email if self.reporter else None,
            "assigned_developer_id": self.assigned_developer_id,
            "assigned_developer_name": self.assigned_developer.name if self.assigned_developer else None,
            "screenshot_path": self.screenshot_path,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }


class BugAssignment(db.Model):
    __tablename__ = "bug_assignments"

    assignment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    bug_id = db.Column(db.Integer, db.ForeignKey("bugs.bug_id"), nullable=False)
    developer_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)
    assigned_by = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)
    assigned_at = db.Column(db.DateTime, default=datetime.utcnow)

    developer = db.relationship("User", foreign_keys=[developer_id])
    assigner = db.relationship("User", foreign_keys=[assigned_by])

    def to_dict(self):
        return {
            "assignment_id": self.assignment_id,
            "bug_id": self.bug_id,
            "developer_id": self.developer_id,
            "developer_name": self.developer.name if self.developer else None,
            "assigned_by": self.assigned_by,
            "assigned_by_name": self.assigner.name if self.assigner else None,
            "assigned_at": self.assigned_at.isoformat() if self.assigned_at else None
        }


class Comment(db.Model):
    __tablename__ = "comments"

    comment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    bug_id = db.Column(db.Integer, db.ForeignKey("bugs.bug_id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)
    comment_text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "comment_id": self.comment_id,
            "bug_id": self.bug_id,
            "user_id": self.user_id,
            "user_name": self.author.name if self.author else None,
            "user_role": self.author.role if self.author else None,
            "comment_text": self.comment_text,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class ActivityLog(db.Model):
    __tablename__ = "activity_logs"

    log_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    bug_id = db.Column(db.Integer, db.ForeignKey("bugs.bug_id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)
    action = db.Column(db.String(100), nullable=False)
    old_value = db.Column(db.String(255), nullable=True)
    new_value = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "log_id": self.log_id,
            "bug_id": self.bug_id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else None,
            "action": self.action,
            "old_value": self.old_value,
            "new_value": self.new_value,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
