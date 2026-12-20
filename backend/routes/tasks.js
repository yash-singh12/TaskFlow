const express = require('express');
const db = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_STATUSES = ['To Do', 'In Progress', 'Review', 'Completed'];

// Allowed status transitions for task workflow
const VALID_TRANSITIONS = {
  'To Do': ['In Progress'],
  'In Progress': ['To Do', 'Review', 'Completed'],
  Review: ['In Progress', 'Completed'],
  Completed: ['Review'],
};

function isProjectMember(projectId, userId) {
  const row = db
    .prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
  return Boolean(row);
}

function canAccessTask(user, task) {
  if (user.role === 'Admin') return true;
  return isProjectMember(task.project_id, user.id);
}

function withOverdueFlag(task) {
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = Boolean(task.due_date && task.due_date < today && task.status !== 'Completed');
  return { ...task, is_overdue: isOverdue };
}

// GET /api/tasks/stats - Dashboard summary counts
router.get('/stats', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  let projectFilterSql = '';
  const params = [];

  if (req.user.role !== 'Admin') {
    projectFilterSql =
      'WHERE t.project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)';
    params.push(req.user.id);
  }

  const totalProjects =
    req.user.role === 'Admin'
      ? db.prepare('SELECT COUNT(*) AS count FROM projects').get().count
      : db
          .prepare('SELECT COUNT(*) AS count FROM project_members WHERE user_id = ?')
          .get(req.user.id).count;

  const taskStats = db
    .prepare(
      `SELECT
        COUNT(*) AS total_tasks,
        SUM(CASE WHEN status != 'Completed' THEN 1 ELSE 0 END) AS pending_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_tasks,
        SUM(CASE WHEN status != 'Completed' AND due_date < ? THEN 1 ELSE 0 END) AS overdue_tasks,
        SUM(CASE WHEN status = 'To Do' THEN 1 ELSE 0 END) AS todo_count,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress_count,
        SUM(CASE WHEN status = 'Review' THEN 1 ELSE 0 END) AS review_count,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_count
      FROM tasks t
      ${projectFilterSql}`
    )
    .get(today, ...params);

  return res.json({
    totalProjects,
    totalTasks: taskStats.total_tasks || 0,
    pendingTasks: taskStats.pending_tasks || 0,
    completedTasks: taskStats.completed_tasks || 0,
    overdueTasks: taskStats.overdue_tasks || 0,
    byStatus: {
      'To Do': taskStats.todo_count || 0,
      'In Progress': taskStats.in_progress_count || 0,
      Review: taskStats.review_count || 0,
      Completed: taskStats.completed_count || 0,
    },
  });
});

// GET /api/tasks - List tasks with search, filters, sorting, and pagination
router.get('/', (req, res) => {
  const {
    project_id,
    search,
    status,
    priority,
    assigned_to,
    overdue,
    sort = 'due_date_asc',
    page = 1,
    limit = 10,
  } = req.query;

  const conditions = [];
  const params = [];

  if (req.user.role !== 'Admin') {
    conditions.push(
      't.project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)'
    );
    params.push(req.user.id);
  }

  if (project_id) {
    conditions.push('t.project_id = ?');
    params.push(Number(project_id));
  }

  if (search && search.trim()) {
    conditions.push('t.title LIKE ?');
    params.push(`%${search.trim()}%`);
  }

  if (status) {
    conditions.push('t.status = ?');
    params.push(status);
  }

  if (priority) {
    conditions.push('t.priority = ?');
    params.push(priority);
  }

  if (assigned_to) {
    conditions.push('t.assigned_to = ?');
    params.push(Number(assigned_to));
  }

  if (overdue === 'true') {
    const today = new Date().toISOString().slice(0, 10);
    conditions.push("t.due_date < ? AND t.status != 'Completed'");
    params.push(today);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = sort === 'due_date_desc' ? 't.due_date DESC' : 't.due_date ASC';

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const offset = (pageNum - 1) * limitNum;

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM tasks t ${whereClause}`)
    .get(...params);

  const tasks = db
    .prepare(
      `SELECT t.*, p.name AS project_name, u.name AS assignee_name
       FROM tasks t
       INNER JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assigned_to
       ${whereClause}
       ORDER BY ${orderBy}, t.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limitNum, offset);

  return res.json({
    tasks: tasks.map(withOverdueFlag),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalRow.count,
      totalPages: Math.max(1, Math.ceil(totalRow.count / limitNum)),
    },
  });
});

// GET /api/tasks/:id - Get task details and comments
router.get('/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const task = db
    .prepare(
      `SELECT t.*, p.name AS project_name, u.name AS assignee_name
       FROM tasks t
       INNER JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE t.id = ?`
    )
    .get(taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  if (!canAccessTask(req.user, task)) {
    return res.status(403).json({ error: 'You do not have access to this task.' });
  }

  const comments = db
    .prepare(
      `SELECT c.*, u.name AS user_name, u.role AS user_role
       FROM task_comments c
       INNER JOIN users u ON u.id = c.user_id
       WHERE c.task_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(taskId);

  return res.json({ task: withOverdueFlag(task), comments });
});

// POST /api/tasks - Create a task (Admin only)
router.post('/', requireAdmin, (req, res) => {
  const { project_id, assigned_to, title, description, status, priority, due_date } = req.body;

  if (!project_id || !title || !due_date) {
    return res.status(400).json({ error: 'Project, title, and due date are required.' });
  }

  const taskStatus = status || 'To Do';
  const taskPriority = priority || 'Medium';

  if (!VALID_STATUSES.includes(taskStatus)) {
    return res.status(400).json({ error: 'Invalid task status.' });
  }

  if (!VALID_PRIORITIES.includes(taskPriority)) {
    return res.status(400).json({ error: 'Invalid task priority.' });
  }

  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(Number(project_id));
  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  const assigneeId = assigned_to ? Number(assigned_to) : null;
  if (assigneeId && !isProjectMember(Number(project_id), assigneeId)) {
    return res
      .status(400)
      .json({ error: 'Selected user is not a member of this project.' });
  }

  const result = db
    .prepare(
      `INSERT INTO tasks (project_id, assigned_to, title, description, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(project_id),
      assigneeId,
      title.trim(),
      (description || '').trim(),
      taskStatus,
      taskPriority,
      due_date
    );

  const created = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json({ task: withOverdueFlag(created) });
});

// PUT /api/tasks/:id - Update task details (Admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const taskId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

  if (!existing) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  const title = req.body.title !== undefined ? req.body.title.trim() : existing.title;
  const description =
    req.body.description !== undefined ? req.body.description.trim() : existing.description;
  const priority = req.body.priority || existing.priority;
  const due_date = req.body.due_date || existing.due_date;
  const status = req.body.status || existing.status;
  const assigned_to =
    req.body.assigned_to !== undefined
      ? req.body.assigned_to
        ? Number(req.body.assigned_to)
        : null
      : existing.assigned_to;

  if (!title || !due_date) {
    return res.status(400).json({ error: 'Title and due date are required.' });
  }

  if (!VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: 'Invalid task priority.' });
  }

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid task status.' });
  }

  if (status !== existing.status && !VALID_TRANSITIONS[existing.status].includes(status)) {
    return res.status(400).json({
      error: `Invalid status transition from "${existing.status}" to "${status}".`,
    });
  }

  if (assigned_to && !isProjectMember(existing.project_id, assigned_to)) {
    return res
      .status(400)
      .json({ error: 'Selected user is not a member of this project.' });
  }

  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, priority = ?, status = ?, due_date = ?, assigned_to = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(title, description, priority, status, due_date, assigned_to, taskId);

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  return res.json({ task: withOverdueFlag(updated) });
});

// PATCH /api/tasks/:id/status - Update task status (Admin or assigned Member)
router.patch('/:id/status', (req, res) => {
  const taskId = Number(req.params.id);
  const { status } = req.body;

  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Valid task status is required.' });
  }

  const updateStatusTx = db.transaction(() => {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return { code: 404, error: 'Task not found.' };
    }

    if (!canAccessTask(req.user, task)) {
      return { code: 403, error: 'You do not have access to this task.' };
    }

    if (req.user.role === 'Member' && task.assigned_to !== req.user.id) {
      return { code: 403, error: 'Members can only update status of tasks assigned to them.' };
    }

    if (status !== task.status && !VALID_TRANSITIONS[task.status].includes(status)) {
      return {
        code: 400,
        error: `Invalid status transition from "${task.status}" to "${status}".`,
      };
    }

    db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      status,
      taskId
    );

    const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    return { code: 200, task: withOverdueFlag(updated) };
  });

  const result = updateStatusTx();
  if (result.error) {
    return res.status(result.code).json({ error: result.error });
  }

  return res.json({ task: result.task });
});

// POST /api/tasks/:id/comments - Add a comment to a task
router.post('/:id/comments', (req, res) => {
  const taskId = Number(req.params.id);
  const { comment } = req.body;

  if (!comment || !comment.trim()) {
    return res.status(400).json({ error: 'Comment cannot be empty.' });
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  if (!canAccessTask(req.user, task)) {
    return res.status(403).json({ error: 'You do not have access to this task.' });
  }

  const result = db
    .prepare('INSERT INTO task_comments (task_id, user_id, comment) VALUES (?, ?, ?)')
    .run(taskId, req.user.id, comment.trim());

  const created = db
    .prepare(
      `SELECT c.*, u.name AS user_name, u.role AS user_role
       FROM task_comments c
       INNER JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    )
    .get(result.lastInsertRowid);

  return res.status(201).json({ comment: created });
});

module.exports = router;

