const fs = require('fs');
const path = require('path');
const { getDb, reinitDb, closeDb } = require('./init');

function getSetting(key) {
    const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
}

function setSetting(key, value) {
    getDb().prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?').run(key, value, value);
}

function getAllSettings() {
    const rows = getDb().prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(r => settings[r.key] = r.value);
    return {
        site_name: settings.site_name || 'My Study Materials',
        revision_interval_days: settings.revision_interval_days || '7'
    };
}

// Chapters
function createChapter(name) {
    const info = getDb().prepare('INSERT INTO chapters (name) VALUES (?)').run(name);
    return getChapterById(info.lastInsertRowid);
}

function getAllChapters() {
    return getDb().prepare(`
        SELECT c.*, COUNT(m.id) as materialCount
        FROM chapters c
        LEFT JOIN materials m ON c.id = m.chapter_id
        GROUP BY c.id
        ORDER BY c.position ASC, c.created_at ASC
    `).all();
}

function getChapterById(id) {
    return getDb().prepare('SELECT * FROM chapters WHERE id = ?').get(id);
}

function renameChapter(id, name) {
    getDb().prepare('UPDATE chapters SET name = ? WHERE id = ?').run(name, id);
}

function deleteChapter(id) {
    const materials = getDb().prepare('SELECT file_path FROM materials WHERE chapter_id = ? AND file_path IS NOT NULL').all(id);
    for (const mat of materials) {
        const fullPath = path.join(__dirname, '..', 'database', 'uploads', mat.file_path);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    getDb().prepare('DELETE FROM chapters WHERE id = ?').run(id);
}

function reorderChapter(id, position) {
    getDb().prepare('UPDATE chapters SET position = ? WHERE id = ?').run(position, id);
}

// Materials
function createMaterial({chapter_id, title, type, file_path, text_content}) {
    const info = getDb().prepare(`
        INSERT INTO materials (chapter_id, title, type, file_path, text_content)
        VALUES (?, ?, ?, ?, ?)
    `).run(chapter_id, title, type, file_path, text_content);
    return getMaterialById(info.lastInsertRowid);
}

function getMaterialById(id) {
    return getDb().prepare('SELECT * FROM materials WHERE id = ?').get(id);
}

function getMaterialsByChapter(chapter_id, {search, sort, order}) {
    let query = 'SELECT * FROM materials WHERE chapter_id = ?';
    const params = [chapter_id];
    
    if (search) {
        query += ' AND title LIKE ?';
        params.push('%' + search + '%');
    }
    
    const validSorts = ['upload_date', 'title', 'status'];
    const sortField = validSorts.includes(sort) ? sort : 'upload_date';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY ${sortField} ${sortOrder}`;
    
    return getDb().prepare(query).all(...params);
}

function updateMaterial(id, {title}) {
    getDb().prepare('UPDATE materials SET title = ? WHERE id = ?').run(title, id);
}

function updateMaterialStatus(id, status) {
    if (status === 'completed') {
        getDb().prepare('UPDATE materials SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
    } else {
        getDb().prepare('UPDATE materials SET status = ?, completed_at = NULL, last_revised_at = NULL, revision_count = 0 WHERE id = ?').run(status, id);
    }
}

function deleteMaterial(id) {
    const mat = getMaterialById(id);
    if (mat && mat.file_path) {
        const fullPath = path.join(__dirname, '..', 'database', 'uploads', mat.file_path);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    getDb().prepare('DELETE FROM materials WHERE id = ?').run(id);
}

function markMaterialRevised(id) {
    getDb().prepare("UPDATE materials SET last_revised_at = datetime('now'), revision_count = revision_count + 1 WHERE id = ?").run(id);
}

function getRevisionStats(intervalDays) {
    const totalCompleted = getDb().prepare("SELECT COUNT(*) as c FROM materials WHERE status = 'completed'").get().c;
    
    const dueCount = getDb().prepare(`
        SELECT COUNT(*) as c FROM materials 
        WHERE status = 'completed' 
        AND revision_count > 0 
        AND last_revised_at < datetime('now', '-' || ? || ' days')
    `).get(intervalDays).c;
    
    const needRevisionCount = getDb().prepare(`
        SELECT COUNT(*) as c FROM materials 
        WHERE status = 'completed' 
        AND revision_count = 0
    `).get().c;
    
    const recentlyRevisedCount = getDb().prepare(`
        SELECT COUNT(*) as c FROM materials 
        WHERE status = 'completed' 
        AND revision_count > 0 
        AND last_revised_at >= datetime('now', '-' || ? || ' days')
    `).get(intervalDays).c;

    return { totalCompleted, dueCount, needRevisionCount, recentlyRevisedCount };
}

function getAllCompletedMaterials(intervalDays) {
    const materials = getDb().prepare(`
        SELECT m.*, c.name as chapter_name 
        FROM materials m 
        JOIN chapters c ON m.chapter_id = c.id 
        WHERE m.status = 'completed'
        ORDER BY m.completed_at DESC
    `).all();

    const { getRevisionStatus } = require('../utils/helpers');
    
    return materials.map(m => {
        m.revisionStatus = getRevisionStatus(m, intervalDays);
        return m;
    });
}

// Newspapers
function createOrUpdateNewspaper(date, file_path) {
    const existing = getNewspaperByDate(date);
    if (existing) {
        if (existing.file_path) {
            const fullPath = path.join(__dirname, '..', 'database', 'uploads', existing.file_path);
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        }
        getDb().prepare('UPDATE newspapers SET file_path = ? WHERE date = ?').run(file_path, date);
    } else {
        getDb().prepare('INSERT INTO newspapers (date, file_path) VALUES (?, ?)').run(date, file_path);
    }
}

function getNewspaperByDate(date) {
    return getDb().prepare('SELECT * FROM newspapers WHERE date = ?').get(date);
}

function deleteNewspaper(date) {
    const existing = getNewspaperByDate(date);
    if (existing && existing.file_path) {
        const fullPath = path.join(__dirname, '..', 'database', 'uploads', existing.file_path);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    getDb().prepare('DELETE FROM newspapers WHERE date = ?').run(date);
}

function getNewspaperCalendar(year, month) {
    const { getDaysInMonth } = require('../utils/helpers');
    const days = getDaysInMonth(year, month);
    
    const newspapers = getDb().prepare('SELECT date FROM newspapers WHERE date LIKE ?').all(`${year}-${String(month).padStart(2, '0')}-%`);
    const hasNewsSet = new Set(newspapers.map(n => n.date));
    const notes = getDb().prepare("SELECT DISTINCT parent_id FROM notes WHERE parent_type = 'newspaper' AND parent_id LIKE ?").all(`${year}-${String(month).padStart(2, '0')}-%`);
    const hasNotesSet = new Set(notes.map(note => note.parent_id));
    
    return days.map(date => ({
        date,
        hasNewspaper: hasNewsSet.has(date),
        hasNotes: hasNotesSet.has(date)
    }));
}

// Notes
function createNote({parent_type, parent_id, title, content}) {
    const info = getDb().prepare(`
        INSERT INTO notes (parent_type, parent_id, title, content) 
        VALUES (?, ?, ?, ?)
    `).run(parent_type, parent_id, title, content);
    return getNoteById(info.lastInsertRowid);
}

function getNoteById(id) {
    return getDb().prepare('SELECT * FROM notes WHERE id = ?').get(id);
}

function getNotesByParent(parent_type, parent_id) {
    return getDb().prepare('SELECT * FROM notes WHERE parent_type = ? AND parent_id = ? ORDER BY created_at DESC').all(parent_type, String(parent_id));
}

function updateNote(id, {title, content}) {
    getDb().prepare('UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(title, content, id);
}

function deleteNote(id) {
    getDb().prepare('DELETE FROM notes WHERE id = ?').run(id);
}

function getDbPath() {
    return path.join(__dirname, '..', 'database');
}

function deleteAllData() {
    const dbDir = path.join(__dirname, '..', 'database');
    const dbFilePath = path.join(dbDir, 'app.db');
    
    // Close DB
    closeDb();
    
    if (fs.existsSync(dbFilePath)) fs.unlinkSync(dbFilePath);
    if (fs.existsSync(dbFilePath + '-wal')) fs.unlinkSync(dbFilePath + '-wal');
    if (fs.existsSync(dbFilePath + '-shm')) fs.unlinkSync(dbFilePath + '-shm');
    
    const uploadsDir = path.join(dbDir, 'uploads');
    if (fs.existsSync(uploadsDir)) {
        fs.rmSync(uploadsDir, { recursive: true, force: true });
    }
    
    reinitDb();
}

function restoreBackup(zipFilePath) {
    const AdmZip = require('adm-zip');
    const zip = new AdmZip(zipFilePath);
    const dbDir = path.join(__dirname, '..', 'database');
    const dbFilePath = path.join(dbDir, 'app.db');

    closeDb();

    if (fs.existsSync(dbFilePath)) fs.unlinkSync(dbFilePath);
    if (fs.existsSync(dbFilePath + '-wal')) fs.unlinkSync(dbFilePath + '-wal');
    if (fs.existsSync(dbFilePath + '-shm')) fs.unlinkSync(dbFilePath + '-shm');
    
    const uploadsDir = path.join(dbDir, 'uploads');
    if (fs.existsSync(uploadsDir)) {
        fs.rmSync(uploadsDir, { recursive: true, force: true });
    }

    zip.extractAllTo(dbDir, true);
    reinitDb();
}

module.exports = {
    getSetting, setSetting, getAllSettings,
    createChapter, getAllChapters, getChapterById, renameChapter, deleteChapter, reorderChapter,
    createMaterial, getMaterialById, getMaterialsByChapter, updateMaterial, updateMaterialStatus, deleteMaterial, markMaterialRevised, getRevisionStats, getAllCompletedMaterials,
    createOrUpdateNewspaper, getNewspaperByDate, deleteNewspaper, getNewspaperCalendar,
    createNote, getNoteById, getNotesByParent, updateNote, deleteNote,
    getDbPath, deleteAllData, restoreBackup
};
