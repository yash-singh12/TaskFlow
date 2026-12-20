# TaskFlow Database Setup & Schema Guide

TaskFlow uses **SQLite** via `better-sqlite3`. The database file (`backend/db/taskflow.db`) is ignored by Git so credentials and local test data are never committed.

---

## 1. Automatic Schema Setup

When the backend starts (`npm run dev` or `npm start`), [backend/db/database.js](file:///home/yash/Documents/TaskFlow/backend/db/database.js):
1. Creates `backend/db/taskflow.db` if it does not exist.
2. Enables foreign key enforcement (`PRAGMA foreign_keys = ON`).
3. Executes [backend/db/schema.sql](file:///home/yash/Documents/TaskFlow/backend/db/schema.sql) to create all tables and indexes.

No manual SQL command is required to initialize the tables.

---

## 2. Seeding Sample Data

To populate a fresh database with sample users, projects, tasks, and comments, run:

```bash
cd backend
npm run seed
```

This runs [backend/db/seed.js](file:///home/yash/Documents/TaskFlow/backend/db/seed.js), which inserts:
- **1 Admin** and **3 Members**
- **2 Projects** (`Website Redesign`, `Mobile App MVP`)
- **6 Tasks** across all statuses (`To Do`, `In Progress`, `Review`, `Completed`), including an overdue task
- **3 Task Comments**

> **Note:** `npm run seed` skips automatically if the `users` table already has rows. To reset your local database and re-seed, delete `backend/db/taskflow.db` and run `npm run seed` again.

### Seeded Demo Accounts
All seeded accounts use the password **`password123`**:

| Role | Name | Email |
| :--- | :--- | :--- |
| Admin | Admin User | `admin@taskflow.local` |
| Member | Aarav Sharma | `aarav@taskflow.local` |
| Member | Priya Patel | `priya@taskflow.local` |
| Member | Rohan Verma | `rohan@taskflow.local` |

You can also view or edit these accounts anytime in [backend/db/seed.js](file:///home/yash/Documents/TaskFlow/backend/db/seed.js).

---

## 3. Schema & Relationships

- **`users`**: `id`, `name`, `email` (`UNIQUE`), `password` (bcrypt hash), `role` (`Admin` | `Member`), `created_at`
- **`projects`**: `id`, `name`, `description`, `start_date`, `deadline`, `created_by` → `users(id)` (`ON DELETE CASCADE`)
- **`project_members`**: `id`, `project_id` → `projects(id)` (`ON DELETE CASCADE`), `user_id` → `users(id)` (`ON DELETE CASCADE`), `UNIQUE(project_id, user_id)`
- **`tasks`**: `id`, `project_id` → `projects(id)` (`ON DELETE CASCADE`), `assigned_to` → `users(id)` (`ON DELETE SET NULL`), `title`, `description`, `status`, `priority`, `due_date`
- **`task_comments`**: `id`, `task_id` → `tasks(id)` (`ON DELETE CASCADE`), `user_id` → `users(id)` (`ON DELETE CASCADE`), `comment`, `created_at`

### Indexes
Indexes are defined in `schema.sql` for common joins, filters, and sorting:
- `idx_project_members_project_id`, `idx_project_members_user_id`
- `idx_tasks_project_id`, `idx_tasks_assigned_to`, `idx_tasks_status`, `idx_tasks_due_date`
- `idx_task_comments_task_id`

