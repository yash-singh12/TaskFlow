# TaskFlow — Project & Task Management System

A simple full-stack project and task management web application built with **React**, **Express.js**, **SQLite**, and **JWT authentication**.

---

## Prerequisites

- Node.js (v18+ recommended)
- npm

---

## Setup & Installation

### 1. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env` (if not already present):
```env
PORT=5000
JWT_SECRET=your_secret_key_here
DB_PATH=./db/taskflow.db
```

Start the backend server:
```bash
npm run dev
```
The SQLite database and tables (`backend/db/schema.sql`) are created automatically when the server starts.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:5000`.

---

## API Documentation

All protected routes require `Authorization: Bearer <token>`.

### Authentication
- `POST /api/auth/register` — Register a user (`{ name, email, password, role }`)
- `POST /api/auth/login` — Login (`{ email, password }`) → returns `{ token, user }`
- `GET /api/auth/me` — Get current user profile
- `GET /api/auth/users` — List all users (Admin only)

### Projects
- `GET /api/projects` — List accessible projects with calculated `progress`
- `POST /api/projects` — Create a project (Admin only)
- `GET /api/projects/:id` — Get project details and members
- `PUT /api/projects/:id` — Update a project (Admin only)
- `DELETE /api/projects/:id` — Delete a project and cascade related data (Admin only)
- `POST /api/projects/:id/members` — Add multiple members (`{ memberIds: [1, 2] }`, Admin only)
- `DELETE /api/projects/:id/members/:userId` — Remove a member and unassign their project tasks (Admin only)

### Tasks & Comments
- `GET /api/tasks/stats` — Dashboard summary counts & status breakdown
- `GET /api/tasks` — List tasks with `project_id`, `search`, `status`, `priority`, `assigned_to`, `overdue=true`, `sort=due_date_asc|due_date_desc`, `page`, `limit`
- `GET /api/tasks/:id` — Get task details and comments
- `POST /api/tasks` — Create a task (Admin only; assignee must be a project member)
- `PUT /api/tasks/:id` — Update task details (Admin only)
- `PATCH /api/tasks/:id/status` — Update task status (Admin or assigned Member; enforces valid transitions)
- `POST /api/tasks/:id/comments` — Add a comment to a task

---

## Technical Explanation

- **Database Relationships:** `projects` reference `users(id)`. `project_members` links `projects` and `users` with `UNIQUE(project_id, user_id)` to prevent duplicate memberships. `tasks` belong to a `project_id` and optionally `assigned_to` a user. `task_comments` belong to `tasks` and `users`. Foreign keys use `ON DELETE CASCADE` (or `SET NULL` for `assigned_to`) with `PRAGMA foreign_keys = ON`.
- **Authentication & Authorization:** Passwords are hashed with `bcryptjs`. JWT tokens carry user `id`, `name`, `email`, and `role`. Backend middleware (`authenticateToken`, `requireAdmin`) and route checks ensure Members can only view projects/tasks they belong to and cannot create/delete projects.
- **Progress Calculation:** Project progress is derived dynamically from task rows (`Math.round((completed_tasks / total_tasks) * 100)`), never stored as a manual percentage.
- **Task Status Workflow:** Valid transitions are enforced on the backend:
  - `To Do` → `In Progress`
  - `In Progress` → `To Do`, `Review`, `Completed`
  - `Review` → `In Progress`, `Completed`
  - `Completed` → `Review`
- **Overdue Tasks:** A task is flagged overdue when `due_date < today` and `status !== 'Completed'`.
- **Transactions & Indexes:** Multi-step operations (creating a project with members, deleting a project, removing a member and unassigning tasks, updating status) run inside SQLite transactions. Indexes are added on `project_id`, `user_id`, `assigned_to`, `status`, `due_date`, and `task_id`.

---

## Known Limitations

- Public registration allows selecting `Admin` or `Member` for easy assignment testing; in production, Admin creation should be restricted.
- No automated test suite is included yet; endpoints and flows are verified manually.

