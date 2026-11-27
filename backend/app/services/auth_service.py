import functools
from datetime import datetime, timezone
import jwt
from flask import request, jsonify, current_app
from app.models.models import User

def generate_token(user):
    payload = {
        "user_id": user.user_id,
        "email": user.email,
        "role": user.role,
        "name": user.name,
        "exp": datetime.now(timezone.utc) + current_app.config["JWT_ACCESS_TOKEN_EXPIRES"]
    }
    token = jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")
    return token

def jwt_required(f):
    @functools.wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get("Authorization", None)
        if not auth_header:
            return jsonify({"error": "Authorization token is missing"}), 401
        
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Invalid Authorization header format. Expected 'Bearer <token>'"}), 401
        
        token = parts[1]
        try:
            payload = jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])
            user = User.query.get(payload["user_id"])
            if not user:
                return jsonify({"error": "User does not exist"}), 401
            request.current_user = user
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401

        return f(*args, **kwargs)
    return decorated_function

def roles_required(*allowed_roles):
    def decorator(f):
        @functools.wraps(f)
        def decorated_function(*args, **kwargs):
            if not hasattr(request, "current_user") or not request.current_user:
                return jsonify({"error": "Unauthorized"}), 401
            
            user_role = request.current_user.role.lower()
            allowed = [r.lower() for r in allowed_roles]
            if user_role not in allowed:
                return jsonify({
                    "error": f"Permission denied. Required role in [{', '.join(allowed)}], but you have role '{user_role}'"
                }), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator
