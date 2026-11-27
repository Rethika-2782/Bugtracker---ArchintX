# Use Case Diagram & Specifications
## Project: BugTrack

```mermaid
flowchart LR
    subgraph Actors
        R["Reporter"]
        D["Developer"]
        A["Admin"]
    end

    subgraph BugTrackSystem ["BugTrack Application"]
        UC1(["Register / Login (JWT)"])
        UC2(["Report New Bug & Upload Screenshot"])
        UC3(["View Reported Bugs"])
        UC4(["Add Comment / Discussion"])
        UC5(["View Assigned Bugs"])
        UC6(["Change Status: OPEN -> IN PROGRESS"])
        UC7(["Resolve Bug & Add Fix Notes"])
        UC8(["View Executive Dashboard & Stats"])
        UC9(["Assign Bug to Developer"])
        UC10(["Verify & Mark CLOSED"])
        UC11(["Manage Users & Roles"])
    end

    R --> UC1
    R --> UC2
    R --> UC3
    R --> UC4

    D --> UC1
    D --> UC4
    D --> UC5
    D --> UC6
    D --> UC7

    A --> UC1
    A --> UC2
    A --> UC3
    A --> UC4
    A --> UC8
    A --> UC9
    A --> UC10
    A --> UC11
```

### Detailed Actor Capabilities

| Actor | Permitted Use Cases | Description |
| :--- | :--- | :--- |
| **Reporter** | UC1, UC2, UC3, UC4 | Can log in, report bugs with screenshots, view their submissions, and participate in discussion threads. |
| **Developer**| UC1, UC4, UC5, UC6, UC7 | Can view assigned defects, move tickets to In Progress, record resolution notes, and mark as Resolved. |
| **Admin**    | UC1 to UC11 | Global supervisor: can manage all bugs, assign developers, verify and close tickets, view analytics, and manage roles. |
