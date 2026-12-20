const express = require('express');
const db = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All project routes require authentication
router.use(authenticateToken);

function canAccessProject(user, projectId) {
  if (user.role === 'Admin') return true;
  const membership = db
    .prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, user.id);
  return Boolean(membership);
}

function attachProgress(project) {
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) AS total_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_tasks
      FROM tasks
      WHERE project_id = ?`
    )
    .get(project.id);

  const totalTasks = counts.total_tasks || 0;
  const completedTasks = counts.completed_tasks || 0;
  const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    ...project,
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
    progress,
  };
}

// GET /api/projects - List accessible projects
router.get('/', (req, res) => {
  let projects;

  if (req.user.role === 'Admin') {
    projects = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  } else {
    projects = db
      .prepare(
        `SELECT p.*
         FROM projects p
         INNER JOIN project_members pm ON pm.project_id = p.id
         WHERE pm.user_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(req.user.id);
  }

  const result = projects.map(attachProgress);
  return res.json({ projects: result });
});

// POST /api/projects - Create a project (Admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, description, start_date, deadline, memberIds } = req.body;

  if (!name || !start_date || !deadline) {
    return res.status(400).json({ error: 'Name, start date, and deadline are required.' });
  }

  if (deadline < start_date) {
    return res.status(400).json({ error: 'Deadline cannot be earlier than start date.' });
  }

  const createProjectTx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO projects (name, description, start_date, deadline, created_by)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(name.trim(), (description || '').trim(), start_date, deadline, req.user.id);

    const projectId = info.lastInsertRowid;

    if (Array.isArray(memberIds) && memberIds.length > 0) {
      const insertMember = db.prepare(
        'INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)'
      );
      for (const userId of memberIds) {
        insertMember.run(projectId, userId);
      }
    }

    return db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  });

  try {
    const project = createProjectTx();
    return res.status(201).json({ project: attachProgress(project) });
  } catch (err) {
    return res.status(400).json({ error: 'Could not create project. Check member IDs.' });
  }
});

// GET /api/projects/:id - Get project details & members
router.get('/:id', (req, res) => {
  const projectId = Number(req.params.id);
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  if (!canAccessProject(req.user, projectId)) {
    return res.status(403).json({ error: 'You do not have access to this project.' });
  }

  const members = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role
       FROM users u
       INNER JOIN project_members pm ON pm.user_id = u.id
       WHERE pm.project_id = ?
       ORDER BY u.name ASC`
    )
    .all(projectId);

  return res.json({
    project: {
      ...attachProgress(project),
      members,
    },
  });
});

// PUT /api/projects/:id - Update a project (Admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const projectId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

  if (!existing) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  const name = req.body.name !== undefined ? req.body.name.trim() : existing.name;
  const description =
    req.body.description !== undefined ? req.body.description.trim() : existing.description;
  const start_date = req.body.start_date || existing.start_date;
  const deadline = req.body.deadline || existing.deadline;

  if (!name || !start_date || !deadline) {
    return res.status(400).json({ error: 'Name, start date, and deadline are required.' });
  }

  if (deadline < start_date) {
    return res.status(400).json({ error: 'Deadline cannot be earlier than start date.' });
  }

  db.prepare(
    `UPDATE projects
     SET name = ?, description = ?, start_date = ?, deadline = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(name, description, start_date, deadline, projectId);

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  return res.json({ project: attachProgress(updated) });
});

// DELETE /api/projects/:id - Delete a project (Admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const projectId = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);

  if (!existing) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  // Foreign keys with ON DELETE CASCADE remove related members, tasks, and comments
  const deleteTx = db.transaction(() => {
    db.prepare('DELETE FROM projects WHERE id = ?').run(projectId);
  });

  deleteTx();
  return res.json({ message: 'Project deleted successfully.' });
});

// POST /api/projects/:id/members - Add multiple members to a project (Admin only)
router.post('/:id/members', requireAdmin, (req, res) => {
  const projectId = Number(req.params.id);
  const { memberIds } = req.body;

  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ error: 'Provide an array of memberIds.' });
  }

  const addMembersTx = db.transaction(() => {
    const insertMember = db.prepare(
      'INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)'
    );
    for (const userId of memberIds) {
      insertMember.run(projectId, userId);
    }
  });

  try {
    addMembersTx();
    const members = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role
         FROM users u
         INNER JOIN project_members pm ON pm.user_id = u.id
         WHERE pm.project_id = ?
         ORDER BY u.name ASC`
      )
      .all(projectId);

    return res.json({ members });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid user ID in memberIds.' });
  }
});

// DELETE /api/projects/:id/members/:userId - Remove a member from a project (Admin only)
router.delete('/:id/members/:userId', requireAdmin, (req, res) => {
  const projectId = Number(req.params.id);
  const userId = Number(req.params.userId);

  const removeMemberTx = db.transaction(() => {
    const result = db
      .prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?')
      .run(projectId, userId);

    // Unassign tasks in this project that belonged to the removed member
    db.prepare(
      'UPDATE tasks SET assigned_to = NULL, updated_at = CURRENT_TIMESTAMP WHERE project_id = ? AND assigned_to = ?'
    ).run(projectId, userId);

    return result;
  });

  const result = removeMemberTx();
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Member not found in this project.' });
  }

  return res.json({ message: 'Member removed from project.' });
});

module.exports = router;

