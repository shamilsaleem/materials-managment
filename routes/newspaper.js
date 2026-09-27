const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/queries');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '..', 'database', 'uploads', 'newspapers');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'));
    }
});

const upload = multer({ storage });

router.get('/:date', (req, res) => {
    try {
        const date = req.params.date;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).send('Invalid date format');
        }
        
        const newspaper = db.getNewspaperByDate(date);
        const notes = db.getNotesByParent('newspaper', date);
        const settings = db.getAllSettings();
        
        res.render('newspaper', {
            siteName: settings.site_name,
            date,
            newspaper,
            notes,
            currentPath: req.originalUrl
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.post('/:date/upload', upload.single('file'), (req, res) => {
    try {
        const date = req.params.date;
        if (req.file) {
            const relativePath = 'newspapers/' + req.file.filename;
            db.createOrUpdateNewspaper(date, relativePath);
        }
        res.redirect(`/newspaper/${date}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error uploading newspaper');
    }
});

router.post('/:date/delete', (req, res) => {
    try {
        db.deleteNewspaper(req.params.date);
        res.redirect(`/newspaper/${req.params.date}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting newspaper');
    }
});

router.get('/:date/file', (req, res) => {
    try {
        const newspaper = db.getNewspaperByDate(req.params.date);
        if (!newspaper || !newspaper.file_path) return res.status(404).send('File not found');
        
        const fullPath = path.join(__dirname, '..', 'database', 'uploads', newspaper.file_path);
        if (!fs.existsSync(fullPath)) return res.status(404).send('File missing on disk');
        
        res.contentType('application/pdf');
        res.sendFile(fullPath);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
