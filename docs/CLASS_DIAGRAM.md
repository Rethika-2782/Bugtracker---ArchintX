# Class Diagram
## Project: BugTrack

```mermaid
classDiagram
    class User {
        +int user_id
        +string name
        +string email
        +string password_hash
        +string role
        +datetime created_at
        +set_password(password)
        +check_password(password) bool
        +to_dict() dict
    }

    class Bug {
        +int bug_id
        +string title
        +string description
        +string category
        +string severity
        +string status
        +int reporter_id
        +int assigned_developer_id
        +string screenshot_path
        +datetime created_at
        +datetime updated_at
        +to_dict() dict
    }

    class BugAssignment {
        +int assignment_id
        +int bug_id
        +int developer_id
        +int assigned_by
        +datetime assigned_at
        +to_dict() dict
    }

    class Comment {
        +int comment_id
        +int bug_id
        +int user_id
        +string comment_text
        +datetime created_at
        +to_dict() dict
    }

    class ActivityLog {
        +int log_id
        +int bug_id
        +int user_id
        +string action
        +string old_value
        +string new_value
        +datetime created_at
        +to_dict() dict
    }

    User "1" --> "*" Bug : reports (reporter_id)
    User "1" --> "*" Bug : handles (assigned_developer_id)
    Bug "1" --> "*" Comment : contains
    User "1" --> "*" Comment : writes
    Bug "1" --> "*" BugAssignment : tracks
    User "1" --> "*" BugAssignment : assigned to
    Bug "1" --> "*" ActivityLog : records
    User "1" --> "*" ActivityLog : generates
```
