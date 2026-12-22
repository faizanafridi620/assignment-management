# Joineazy – Assignment Management System

A full-stack assignment management platform that helps students collaborate in groups, access assignments, confirm submissions, and allows administrators to manage assignments and track submission progress.

---

## 1. Overview of Implementation

Joineazy is a role-based assignment management system built to simplify assignment distribution and group collaboration.

### Student
- Register and log in securely.
- Create groups and add registered students using email addresses.
- View group members and group information.
- View assignments assigned to all students or selected groups.
- Access assignment submission links hosted on OneDrive.
- Confirm assignment submissions for their groups.
- View submission confirmation status.

### Admin
- Log in using an administrator account.
- Create assignments with a title, description, due date, and OneDrive link.
- Assign assignments to all students or selected groups.
- View all assignments and available groups.
- Track assignment submissions group-wise and student-wise.
- View submitted and pending confirmation summaries.

### Security
- JWT-based authentication.
- Role-based authorization.
- Password hashing using bcrypt.
- Protected API endpoints.
- PostgreSQL constraints for data integrity.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Authentication | JWT, bcrypt |
| Database | PostgreSQL |
| Database Hosting | Neon |
| Backend Hosting | Render |
| Frontend Hosting | Vercel |
| Version Control | Git, GitHub |

---

## 3. Project Structure

```text
assignment-management/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── group.controller.js
│   │   └── assignment.controller.js
│   ├── middleware/
│   │   └── auth.middleware.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── group.routes.js
│   │   ├── assignment.routes.js
│   │   └── user.routes.js
│   ├── .env
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## 4. Setup and Run Instructions

### Prerequisites
- Node.js and npm
- PostgreSQL database (local or hosted)
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/faizanafridi620/assignment-management.git
cd assignment-management
```

### Step 2: Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=1d
NODE_ENV=development
```

Start the backend:

```bash
npm start
```

Backend URL:

```text
http://localhost:5000
```

### Step 3: Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### Step 4: Database Setup

1. Create a PostgreSQL database.
2. Configure `DATABASE_URL` in the backend `.env` file.
3. Create the required tables and enum types according to the database schema documented below.
4. Ensure the database user has the required permissions.


---

## 5. API Documentation

**Base URL (local):**

```text
http://localhost:5000/api
```

Protected endpoints require a JWT token:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### 5.1 Authentication APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/register` | Register a student | Public |
| POST | `/auth/login` | Authenticate a user | Public |
| GET | `/users/profile` | Get authenticated user profile | Authenticated |
| GET | `/users/admin` | Verify admin access | Admin |

**Register request:**

```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "password123"
}
```

**Login request:**

```json
{
  "email": "student@example.com",
  "password": "password123"
}
```

### 5.2 Group APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/groups` | Create a group | Student |
| GET | `/groups/my` | Get groups belonging to the logged-in student | Student |
| GET | `/groups/:groupId/members` | Get group members | Student |
| POST | `/groups/:groupId/members` | Add a student using email | Student |
| GET | `/groups` | Get all groups | Admin |

**Create group request:**

```json
{
  "name": "Project Group A"
}
```

**Add group member request:**

```json
{
  "email": "member@example.com"
}
```

### 5.3 Assignment APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/assignments` | Create an assignment | Admin |
| GET | `/assignments` | Get all assignments | Admin |
| GET | `/assignments/student` | Get assignments available to the student | Student |
| POST | `/assignments/:assignmentId/confirm` | Confirm assignment submission for a group | Student |
| GET | `/assignments/:assignmentId/submissions` | Track assignment submissions | Admin |

**Create assignment request:**

```json
{
  "title": "Web Development Assignment",
  "description": "Build a responsive web application.",
  "dueDate": "2026-12-30",
  "oneDriveLink": "https://example.com/assignment",
  "assignmentScope": "ALL_STUDENTS",
  "groupIds": []
}
```

For selected groups, use `"assignmentScope": "SELECTED_GROUPS"` and provide the relevant group UUIDs in `groupIds`.

**Confirm submission request:**

```text
POST /assignments/:assignmentId/confirm
```

```json
{
  "groupId": "GROUP_UUID"
}
```

### 5.4 Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check backend health |

---

## 6. Database Schema and Relationships

Joineazy uses PostgreSQL with six primary tables.

### 6.1 Tables

**1. users**

Stores student and administrator account information.

| Column | Description |
|---|---|
| id | UUID primary key |
| name | User's full name |
| email | Unique email address |
| password | Bcrypt-hashed password |
| role | STUDENT or ADMIN |
| created_at | Account creation timestamp |

**2. groups**

Stores group information.

| Column | Description |
|---|---|
| id | UUID primary key |
| name | Group name |
| created_by | Foreign key referencing users.id |
| created_at | Group creation timestamp |

**3. group_members**

Maintains the many-to-many relationship between users and groups.

| Column | Description |
|---|---|
| id | UUID primary key |
| group_id | Foreign key referencing groups.id |
| student_id | Foreign key referencing users.id |
| joined_at | Membership timestamp |

A unique constraint on `(group_id, student_id)` prevents duplicate memberships.

**4. assignments**

Stores assignment details.

| Column | Description |
|---|---|
| id | UUID primary key |
| title | Assignment title |
| description | Assignment description |
| due_date | Assignment deadline |
| one_drive_link | OneDrive submission link |
| assignment_scope | ALL_STUDENTS or SELECTED_GROUPS |
| created_by | Foreign key referencing users.id |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

**5. assignment_groups**

Maps assignments to selected groups.

| Column | Description |
|---|---|
| id | UUID primary key |
| assignment_id | Foreign key referencing assignments.id |
| group_id | Foreign key referencing groups.id |

A unique constraint on `(assignment_id, group_id)` prevents duplicate mappings.

**6. submission_confirmations**

Stores student submission confirmation records.

| Column | Description |
|---|---|
| id | UUID primary key |
| assignment_id | Foreign key referencing assignments.id |
| group_id | Foreign key referencing groups.id |
| student_id | Foreign key referencing users.id |
| is_confirmed | Confirmation status |
| confirmed_at | Confirmation timestamp |

A unique constraint on `(assignment_id, group_id, student_id)` ensures one confirmation record per student, group, and assignment.

A check constraint ensures that `confirmed_at` is null when `is_confirmed` is false and populated when it is true.

### 6.2 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ GROUPS : creates
    USERS ||--o{ GROUP_MEMBERS : joins
    GROUPS ||--o{ GROUP_MEMBERS : contains

    USERS ||--o{ ASSIGNMENTS : creates

    ASSIGNMENTS ||--o{ ASSIGNMENT_GROUPS : assigned_to
    GROUPS ||--o{ ASSIGNMENT_GROUPS : receives

    ASSIGNMENTS ||--o{ SUBMISSION_CONFIRMATIONS : tracks
    GROUPS ||--o{ SUBMISSION_CONFIRMATIONS : has
    USERS ||--o{ SUBMISSION_CONFIRMATIONS : confirms

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password
        enum role
        timestamptz created_at
    }

    GROUPS {
        uuid id PK
        varchar name
        uuid created_by FK
        timestamptz created_at
    }

    GROUP_MEMBERS {
        uuid id PK
        uuid group_id FK
        uuid student_id FK
        timestamptz joined_at
    }

    ASSIGNMENTS {
        uuid id PK
        varchar title
        text description
        date due_date
        text one_drive_link
        enum assignment_scope
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    ASSIGNMENT_GROUPS {
        uuid id PK
        uuid assignment_id FK
        uuid group_id FK
    }

    SUBMISSION_CONFIRMATIONS {
        uuid id PK
        uuid assignment_id FK
        uuid group_id FK
        uuid student_id FK
        boolean is_confirmed
        timestamptz confirmed_at
    }
```

---

## 7. Architecture Overview

Joineazy follows a three-layer architecture consisting of the React frontend, Express backend, and PostgreSQL database.

### 7.1 Application Flow

```mermaid
flowchart TD
    A[User: Student or Admin] --> B[React Frontend]
    B --> C[React Router and Protected Routes]
    C --> D[Axios API Client]
    D --> E[Express REST API]
    E --> F[JWT Authentication Middleware]
    F --> G[Role Authorization]
    G --> H[Controllers]
    H --> I[PostgreSQL Database]
    I --> H
    H --> D
    D --> B
    B --> J[Dashboard UI]
```

### 7.2 Frontend Architecture

- React components provide reusable UI elements.
- React Router manages application navigation.
- Protected routes restrict access based on user roles.
- AuthContext manages authentication state.
- Axios handles API communication.
- JWT tokens are stored in browser localStorage and attached to protected requests through an Axios interceptor.

### 7.3 Backend Architecture

- Express.js exposes REST API endpoints.
- Routes define the available API operations.
- Authentication middleware validates JWT tokens.
- Role authorization middleware restricts access to student and admin operations.
- Controllers handle application logic and database operations.
- PostgreSQL queries retrieve and modify application data.
- Database transactions are used for related operations that should succeed or fail together.

### 7.4 Database Flow

The PostgreSQL database stores user accounts, group memberships, assignments, assignment-group mappings, and submission confirmations.

Foreign keys maintain relationships between records, while unique constraints prevent duplicate memberships, assignment mappings, and confirmations.

---

## 8. Key Design and Deployment Decisions

### 8.1 Role-Based Access Control

Student and admin operations are separated using JWT authentication and role-based authorization middleware.

### 8.2 PostgreSQL Relational Database

PostgreSQL was selected because the application contains interconnected entities such as users, groups, assignments, and submissions.

### 8.3 Group-Based Assignment Distribution

Two assignment scopes are supported:

- `ALL_STUDENTS`: Available to students across their groups.
- `SELECTED_GROUPS`: Available only to students belonging to the selected groups.

The `assignment_groups` table stores explicit mappings only for selected-group assignments.

### 8.4 Group-Specific Submission Confirmation

Submission confirmation is tracked using the combination of assignment, group, and student.

### 8.5 OneDrive Integration

Assignment files are accessed through externally hosted OneDrive links. The application stores and displays the provided links rather than storing assignment files directly.

### 8.6 Deployment Decisions

| Component | Platform | Purpose |
|---|---|---|
| Frontend | Vercel | React application hosting |
| Backend | Render | Express API hosting |
| Database | Neon | Hosted PostgreSQL database |
| Repository | GitHub | Source code management |

Environment variables configure database connections, JWT secrets, and frontend API URLs.

CORS allows requests from the deployed frontend and local development environment.

---

## 9. Environment Variables

### Backend

| Variable | Purpose |
|---|---|
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | JWT expiration duration |
| `NODE_ENV` | Application environment |

### Frontend

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL |


---

