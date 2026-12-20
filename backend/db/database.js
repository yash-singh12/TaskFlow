const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.resolve(__dirname, '..', process.env.DB_PATH || './db/taskflow.db');
const schemaPath = path.join(__dirname, 'schema.sql');

// Ensure db directory exists
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

// Enforce foreign key constraints on every connection
db.pragma('foreign_keys = ON');

// Initialize tables and indexes from schema.sql
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

module.exports = db;

