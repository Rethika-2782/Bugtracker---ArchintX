# Software Requirements Specification (SRS)
## Project: BugTrack – Agile Bug Tracking & Management System

### 1. Introduction
#### 1.1 Purpose
This document specifies the software requirements for **BugTrack**, an individual Software Engineering internship project. BugTrack is an Agile Bug Tracking and Management System designed with a private-operations aesthetic (warm ivory, deep burgundy, charcoal black, and muted antique gold) and an intuitive role-based workflow.

#### 1.2 Scope of the System
The system facilitates structured defect lifecycle tracking across 3 distinct roles: **Reporter**, **Developer**, and **Admin**. It provides end-to-end defect management through an explicit lifecycle:
$$\text{OPEN} \longrightarrow \text{IN PROGRESS} \longrightarrow \text{RESOLVED} \longrightarrow \text{CLOSED}$$

---

### 2. Overall Description
#### 2.1 Product Perspective
BugTrack operates as a modern client-server web application. The frontend is built using React.js, Vite, and Tailwind CSS; the backend is powered by Python Flask REST API; data is persistently managed using MySQL with SQLAlchemy ORM (and SQLite test/local fallback).

#### 2.2 User Characteristics
- **Reporter**: QA engineers or clients who submit bug reports, attach screenshot evidence, view their reported bugs, and comment.
- **Developer**: Software engineers who review assigned defects, transition statuses to "IN PROGRESS", record fix notes, and mark them as "RESOLVED".
- **Admin**: Engineering managers and team leads who assign bugs, verify fixes, close bugs, and administer user roles.

---

### 3. Functional Requirements

#### FR-01: Authentication & Authorization
- Secure JWT-based token generation.
- Password hashing utilizing industry-standard pbkdf2/scrypt via Werkzeug.
- Role-based route guards in both backend middleware and frontend navigation.

#### FR-02: Defect Lifecycle Management
- **FR-02.1 Creation**: Reporter can create bugs specifying Title, Category, Severity (Low, Medium, High, Critical), Description, and optional diagnostic screenshot image.
- **FR-02.2 Assignment**: Admin can assign unassigned or reassigned bugs to designated developers.
- **FR-02.3 Progress Tracking**: Assigned developer moves bug from `OPEN` to `IN PROGRESS`.
- **FR-02.4 Resolution**: Assigned developer marks bug as `RESOLVED` and attaches mandatory resolution notes.
- **FR-02.5 Closure**: Admin verifies fix and transitions bug to `CLOSED`.

#### FR-03: Filtering & Search
- Filter defects dynamically by Status (`OPEN`, `IN PROGRESS`, `RESOLVED`, `CLOSED`), Severity (`Low`, `Medium`, `High`, `Critical`), Category, and text keyword search.

#### FR-04: Discussion & Audit Trail
- Threaded chronological comments on any bug record.
- Automated immutable activity logs for state mutations (creation, assignment, status change, comments).

#### FR-05: Executive Analytics
- Real-time aggregation of total bugs, status distribution, severity ratios, and recent activities.

---

### 4. Non-Functional Requirements
- **NFR-01 Security**: Token expiration, parameterized SQL queries against SQL injection, file extension verification for uploaded images.
- **NFR-02 Performance**: Sub-200ms REST API response latency for all query endpoints.
- **NFR-03 Responsiveness**: Complete mobile, tablet, and desktop adaptive rendering using Tailwind CSS.
- **NFR-04 Usability**: High-contrast, elegant serif and sans typography, clear status indicators.
