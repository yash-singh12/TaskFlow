require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function seed() {
  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existingUsers > 0) {
    console.log('Database already has data. Skipping seed.');
    return;
  }

  const passwordHash = bcrypt.hashSync('password123', 10);

  const runSeed = db.transaction(() => {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
    );

    const adminId = insertUser.run('Admin User', 'admin@taskflow.local', passwordHash, 'Admin').lastInsertRowid;
    const aaravId = insertUser.run('Aarav Sharma', 'aarav@taskflow.local', passwordHash, 'Member').lastInsertRowid;
    const priyaId = insertUser.run('Priya Patel', 'priya@taskflow.local', passwordHash, 'Member').lastInsertRowid;
    const rohanId = insertUser.run('Rohan Verma', 'rohan@taskflow.local', passwordHash, 'Member').lastInsertRowid;

    const insertProject = db.prepare(
      'INSERT INTO projects (name, description, start_date, deadline, created_by) VALUES (?, ?, ?, ?, ?)'
    );

    const webProjectId = insertProject.run(
      'Website Redesign',
      'Refresh the company website with cleaner layout and faster pages.',
      dateOffset(-10),
      dateOffset(20),
      adminId
    ).lastInsertRowid;

    const appProjectId = insertProject.run(
      'Mobile App MVP',
      'Build the first version of the customer mobile app.',
      dateOffset(-5),
      dateOffset(30),
      adminId
    ).lastInsertRowid;

    const insertMember = db.prepare(
      'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)'
    );

    insertMember.run(webProjectId, aaravId);
    insertMember.run(webProjectId, priyaId);
    insertMember.run(appProjectId, priyaId);
    insertMember.run(appProjectId, rohanId);

    const insertTask = db.prepare(
      `INSERT INTO tasks (project_id, assigned_to, title, description, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const t1 = insertTask.run(
      webProjectId,
      aaravId,
      'Design homepage wireframe',
      'Create a clean wireframe for the hero section and feature cards.',
      'Completed',
      'High',
      dateOffset(-2)
    ).lastInsertRowid;

    const t2 = insertTask.run(
      webProjectId,
      priyaId,
      'Build responsive navbar',
      'Implement top navigation bar that collapses cleanly on mobile.',
      'In Progress',
      'Medium',
      dateOffset(-3) // Overdue task for testing
    ).lastInsertRowid;

    insertTask.run(
      webProjectId,
      aaravId,
      'Write landing page copy',
      'Draft short headings and call-to-action text.',
      'Review',
      'Low',
      dateOffset(4)
    );

    insertTask.run(
      webProjectId,
      priyaId,
      'Set up contact form',
      'Add client-side validation and submit state.',
      'To Do',
      'Medium',
      dateOffset(10)
    );

    insertTask.run(
      appProjectId,
      priyaId,
      'Implement login screen',
      'Connect email/password login form to the auth API.',
      'Completed',
      'High',
      dateOffset(-1)
    );

    insertTask.run(
      appProjectId,
      rohanId,
      'Connect push notifications',
      'Configure device token registration for task reminders.',
      'To Do',
      'High',
      dateOffset(7)
    );

    const insertComment = db.prepare(
      'INSERT INTO task_comments (task_id, user_id, comment) VALUES (?, ?, ?)'
    );

    insertComment.run(t1, adminId, 'Looks clean, approved!');
    insertComment.run(t2, priyaId, 'Working on the mobile menu toggle now.');
    insertComment.run(t2, adminId, 'Please prioritize this since the due date passed.');
  });

  runSeed();

  console.log('Seed completed! Demo accounts (password: password123):');
  console.log('  Admin : admin@taskflow.local');
  console.log('  Member: aarav@taskflow.local');
  console.log('  Member: priya@taskflow.local');
  console.log('  Member: rohan@taskflow.local');
}

seed();

