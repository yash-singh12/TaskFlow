# TaskFlow API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require the following header:
```http
Authorization: Bearer <jwt_token>
```

Error responses use a consistent JSON format:
```json
{
  "error": "Descriptive error message."
}
```

---

## 1. Authentication (`/api/auth`)

### Register User
`POST /api/auth/register`

**Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@taskflow.local",
  "password": "password123",
  "role": "Member"
}
```
> `role` is optional and defaults to `"Member"`. Allowed values: `"Admin"`, `"Member"`.

**Response (`201 Created`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "name": "Aarav Sharma",
    "email": "aarav@taskflow.local",
    "role": "Member"
  }
}
```

---

### Login User
`POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@taskflow.local",
  "password": "password123"
}
```

**Response (`200 OK`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Admin User",
    "email": "admin@taskflow.local",
    "role": "Admin"
  }
}
```

---

### Get Current User
`GET /api/auth/me` *(Protected)*

**Response (`200 OK`):**
```json
{
  "user": {
    "id": 1,
    "name": "Admin User",
    "email": "admin@taskflow.local",
    "role": "Admin",
    "created_at": "2026-12-20 10:00:00"
  }
}
```

---

### List All Users
`GET /api/auth/users` *(Protected — Admin only)*

**Response (`200 OK`):**
```json
{
  "users": [
    {
      "id": 1,
      "name": "Admin User",
      "email": "admin@taskflow.local",
      "role": "Admin",
      "created_at": "2026-12-20 10:00:00"
    }
  ]
}
```

---

## 2. Projects (`/api/projects`)

### List Accessible Projects
`GET /api/projects` *(Protected)*

- Admins receive all projects.
- Members receive only projects they belong to.

**Response (`200 OK`):**
```json
{
  "projects": [
    {
      "id": 1,
      "name": "Website Redesign",
      "description": "Refresh the company website.",
      "start_date": "2026-12-10",
      "deadline": "2027-01-09",
      "created_by": 1,
      "total_tasks": 4,
      "completed_tasks": 1,
      "progress": 25
    }
  ]
}
```

---

### Create Project
`POST /api/projects` *(Protected — Admin only)*

**Request Body:**
```json
{
  "name": "Website Redesign",
  "description": "Refresh the company website.",
  "start_date": "2026-12-10",
  "deadline": "2027-01-09",
  "memberIds": [2, 3]
}
```

**Response (`201 Created`):**
```json
{
  "project": {
    "id": 1,
    "name": "Website Redesign",
    "description": "Refresh the company website.",
    "start_date": "2026-12-10",
    "deadline": "2027-01-09",
    "created_by": 1,
    "total_tasks": 0,
    "completed_tasks": 0,
    "progress": 0
  }
}
```

---

### Get Project Details
`GET /api/projects/:id` *(Protected — Admin or project member)*

**Response (`200 OK`):**
```json
{
  "project": {
    "id": 1,
    "name": "Website Redesign",
    "description": "Refresh the company website.",
    "start_date": "2026-12-10",
    "deadline": "2027-01-09",
    "total_tasks": 4,
    "completed_tasks": 1,
    "progress": 25,
    "members": [
      {
        "id": 2,
        "name": "Aarav Sharma",
        "email": "aarav@taskflow.local",
        "role": "Member"
      }
    ]
  }
}
```

---

### Update Project
`PUT /api/projects/:id` *(Protected — Admin only)*

**Request Body:**
```json
{
  "name": "Website Redesign v2",
  "description": "Updated scope",
  "start_date": "2026-12-10",
  "deadline": "2027-01-15"
}
```

**Response (`200 OK`):** Returns `{ "project": { ... } }`.

---

### Delete Project
`DELETE /api/projects/:id` *(Protected — Admin only)*

Cascades deletion to `project_members`, `tasks`, and `task_comments`.

**Response (`200 OK`):**
```json
{
  "message": "Project deleted successfully."
}
```

---

### Add Members to Project
`POST /api/projects/:id/members` *(Protected — Admin only)*

**Request Body:**
```json
{
  "memberIds": [2, 3]
}
```

**Response (`200 OK`):** Returns `{ "members": [ ... ] }`.

---

### Remove Member from Project
`DELETE /api/projects/:id/members/:userId` *(Protected — Admin only)*

Removes the user from the project and unassigns their tasks in that project (`assigned_to = NULL`).

**Response (`200 OK`):**
```json
{
  "message": "Member removed from project."
}
```

---

## 3. Tasks & Comments (`/api/tasks`)

### Dashboard Stats
`GET /api/tasks/stats` *(Protected)*

**Response (`200 OK`):**
```json
{
  "totalProjects": 2,
  "totalTasks": 6,
  "pendingTasks": 4,
  "completedTasks": 2,
  "overdueTasks": 1,
  "byStatus": {
    "To Do": 2,
    "In Progress": 1,
    "Review": 1,
    "Completed": 2
  }
}
```

---

### List Tasks (Search, Filter, Sort, Pagination)
`GET /api/tasks` *(Protected)*

**Query Parameters:**
- `project_id` (number)
- `search` (string — matches task title)
- `status` (`To Do` | `In Progress` | `Review` | `Completed`)
- `priority` (`Low` | `Medium` | `High`)
- `assigned_to` (user ID)
- `overdue` (`true`)
- `sort` (`due_date_asc` | `due_date_desc`)
- `page` (default `1`)
- `limit` (default `10`, max `50`)

**Response (`200 OK`):**
```json
{
  "tasks": [
    {
      "id": 2,
      "project_id": 1,
      "project_name": "Website Redesign",
      "assigned_to": 3,
      "assignee_name": "Priya Patel",
      "title": "Build responsive navbar",
      "description": "Implement top navigation bar.",
      "status": "In Progress",
      "priority": "Medium",
      "due_date": "2026-12-17",
      "is_overdue": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### Get Task Details & Comments
`GET /api/tasks/:id` *(Protected — Admin or project member)*

**Response (`200 OK`):**
```json
{
  "task": {
    "id": 2,
    "project_id": 1,
    "project_name": "Website Redesign",
    "assigned_to": 3,
    "assignee_name": "Priya Patel",
    "title": "Build responsive navbar",
    "status": "In Progress",
    "priority": "Medium",
    "due_date": "2026-12-17",
    "is_overdue": true
  },
  "comments": [
    {
      "id": 2,
      "task_id": 2,
      "user_id": 3,
      "user_name": "Priya Patel",
      "user_role": "Member",
      "comment": "Working on the mobile menu toggle now.",
      "created_at": "2026-12-20 10:15:00"
    }
  ]
}
```

---

### Create Task
`POST /api/tasks` *(Protected — Admin only)*

> Rejects with `400` if `assigned_to` is not a member of `project_id`.

**Request Body:**
```json
{
  "project_id": 1,
  "assigned_to": 2,
  "title": "Set up contact form",
  "description": "Add validation and submit state.",
  "priority": "Medium",
  "status": "To Do",
  "due_date": "2026-12-30"
}
```

**Response (`201 Created`):** Returns `{ "task": { ... } }`.

---

### Update Task Details
`PUT /api/tasks/:id` *(Protected — Admin only)*

Validates priority, status transitions, and project membership for `assigned_to`.

**Response (`200 OK`):** Returns `{ "task": { ... } }`.

---

### Update Task Status
`PATCH /api/tasks/:id/status` *(Protected — Admin or assigned Member)*

**Request Body:**
```json
{
  "status": "Review"
}
```

**Allowed Transitions:**
- `To Do` → `In Progress`
- `In Progress` → `To Do`, `Review`, `Completed`
- `Review` → `In Progress`, `Completed`
- `Completed` → `Review`

**Response (`200 OK`):** Returns `{ "task": { ... } }`.

---

### Add Task Comment
`POST /api/tasks/:id/comments` *(Protected — Admin or project member)*

**Request Body:**
```json
{
  "comment": "Ready for review."
}
```

**Response (`201 Created`):** Returns `{ "comment": { ... } }`.

