# TaskFlow — Project & Task Management System

TaskFlow is a full-stack project and task management web application built with **React**, **Express.js**, **SQLite**, and **JWT authentication**. It allows Admins to create projects, manage team members, and assign tasks, while Members can view their assigned projects, track deadlines, update task statuses through a defined workflow, and collaborate via comments.

### Roles & Capabilities
- **Admin:** Create, update, and delete projects; add or remove project members; create and assign tasks; view all users, projects, and dashboard analytics.
- **Member:** View only projects they belong to; filter, search, and sort tasks; update status on tasks assigned to them; add comments on project tasks.

---

## Documentation

- **API Documentation (sample requests & responses):** [docs/API.md](docs/API.md)
- **Database Setup & Schema Guide:** [docs/DATABASE.md](docs/DATABASE.md)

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

(Optional) Seed sample users, projects, tasks, and comments:
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```
The SQLite database and tables (`backend/db/schema.sql`) are created automatically when the server starts. See [docs/DATABASE.md](docs/DATABASE.md) for full database details.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:5000`.

---

## Demo / Seed Credentials

If you run `npm run seed` in `backend/`, the following accounts are created (password for all: **`password123`**):

- **Admin:** `admin@taskflow.local`
- **Members:** `aarav@taskflow.local`, `priya@taskflow.local`, `rohan@taskflow.local`

You can inspect or customize all seeded emails and sample records in [backend/db/seed.js](backend/db/seed.js).

---

## Screenshots

### Login
![Login Screen](docs/screenshots/login.png)

### Dashboard & Analytics
![Dashboard Screen](docs/screenshots/dashboard.png)

### Project Details, Members & Tasks
![Project Details Screen](docs/screenshots/project-details.png)

### Task Details & Comments
![Task Details Screen](docs/screenshots/task-details.png)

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

- **Open Admin Registration:** Anyone can register as an `Admin` or `Member` for easy testing; in a real app, Admin accounts should only be created by another Admin.
- **No Concurrent Edit Check:** If two users update the same task at the exact same time, the latest save overwrites the earlier one (no version check yet).
- **Manual Testing Only:** All features and API routes were tested manually; automated unit/integration tests are not added yet.
