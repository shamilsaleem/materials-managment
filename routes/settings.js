const express = require('express');
const router = express.Router();
const archiver = require('archiver');
const AdmZip = require('adm-zip');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/queries');
const helper = require('../utils/helpers');

const upload = multer({ dest: path.join(__dirname, '..', 'database', 'tmp') });

router.get('/', (req, res) => {
    try {
        const settings = db.getAllSettings();
        const dbSize = helper.getFolderSize(db.getDbPath());
        res.render('settings', {
            siteName: settings.site_name,
            settings,
            currentPath: req.originalUrl,
            message: req.query.message || null,
            dbSize
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.post('/save', (req, res) => {
    try {
        const { site_name, revision_interval_days } = req.body;
        if (site_name) db.setSetting('site_name', site_name);
        if (revision_interval_days) db.setSetting('revision_interval_days', revision_interval_days);

        res.redirect('/settings?message=Settings saved');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error saving settings');
    }
});

router.get('/backup', (req, res) => {
    try {
        const dbPath = db.getDbPath();
        const dateStr = new Date().toISOString().split('T')[0];
        const filename = `backup-${dateStr}.zip`;

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);

        const archive = archiver('zip', { zlib: { level: 9 } });
        archive.pipe(res);
        archive.directory(dbPath, false);
        archive.finalize();
    } catch (err) {
        console.error(err);
        res.status(500).send('Error creating backup');
    }
});

router.post('/restore', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.redirect('/settings?message=No file uploaded');
        }

        db.restoreBackup(req.file.path);

        try { fs.unlinkSync(req.file.path); } catch (e) { }

        res.redirect('/settings?message=Database restored successfully');
    } catch (err) {
        console.error(err);
        if (req.file && fs.existsSync(req.file.path)) {
            try { fs.unlinkSync(req.file.path); } catch (e) { }
        }
        res.redirect('/settings?message=Error restoring backup');
    }
});

router.post('/delete-database', (req, res) => {
    try {
        db.deleteAllData();
        res.redirect('/settings?message=Database deleted successfully');
    } catch (err) {
        console.error(err);
        res.redirect('/settings?message=Error deleting database');
    }
});

module.exports = router;
