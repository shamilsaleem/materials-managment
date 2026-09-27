let Database;
try {
    const sqlite = require('node:sqlite');
    Database = sqlite.DatabaseSync;
} catch (e) {
    Database = require('better-sqlite3');
}
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database', 'app.db');
const dbDir = path.join(__dirname, '..', 'database');
const uploadsDir = path.join(dbDir, 'uploads');
const materialsDir = path.join(uploadsDir, 'materials');
const newspapersDir = path.join(uploadsDir, 'newspapers');

[dbDir, uploadsDir, materialsDir, newspapersDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

function initDb() {
    const db = new Database(dbPath);
    if (typeof db.pragma === 'function') {
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
    } else {
        db.exec('PRAGMA journal_mode = WAL;');
        db.exec('PRAGMA foreign_keys = ON;');
    }

    db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      position INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('pdf','image','video','text')),
      file_path TEXT,
      text_content TEXT,
      status TEXT DEFAULT 'not_opened' CHECK(status IN ('not_opened','learning','completed')),
      upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_opened_at DATETIME,
      completed_at DATETIME,
      last_revised_at DATETIME,
      revision_count INTEGER DEFAULT 0,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_type TEXT NOT NULL CHECK(parent_type IN ('material','newspaper')),
      parent_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS newspapers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT UNIQUE NOT NULL,
      file_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    `);

    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    insertSetting.run('site_name', 'My Study Materials');
    insertSetting.run('revision_interval_days', '7');

    return db;
}

let dbInstance = initDb();
module.exports = {
    getDb: () => dbInstance,
    reinitDb: () => {
        try {
            if (dbInstance) dbInstance.close();
        } catch (e) {}
        dbInstance = initDb();
    },
    closeDb: () => {
        try {
            if (dbInstance) dbInstance.close();
        } catch (e) {}
    }
};
