const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/queries');
const { getRevisionStatus } = require('../utils/helpers');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '..', 'database', 'uploads', 'materials');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'));
    }
});

const upload = multer({ storage });

router.post('/add', upload.single('file'), (req, res) => {
    try {
        const { chapter_id, title, type, text_content } = req.body;
        let file_path = null;
        
        if (type !== 'text' && req.file) {
            file_path = 'materials/' + req.file.filename;
        }
        
        db.createMaterial({ chapter_id, title, type, file_path, text_content: type === 'text' ? text_content : null });
        res.redirect(`/chapters/${chapter_id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding material');
    }
});

router.get('/:id', (req, res) => {
    try {
        const material = db.getMaterialById(req.params.id);
        if (!material) return res.status(404).send('Material not found');
        
        const chapter = db.getChapterById(material.chapter_id);
        const notes = db.getNotesByParent('material', material.id);
        
        const settings = db.getAllSettings();
        const intervalDays = parseInt(settings.revision_interval_days) || 7;
        
        const revisionStatus = getRevisionStatus(material, intervalDays);
        
        res.render('material', {
            siteName: settings.site_name,
            material,
            chapter,
            notes,
            revisionStatus,
            intervalDays,
            currentPath: req.originalUrl
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.get('/:id/file', (req, res) => {
    try {
        const material = db.getMaterialById(req.params.id);
        if (!material || !material.file_path) return res.status(404).send('File not found');
        
        const fullPath = path.join(__dirname, '..', 'database', 'uploads', material.file_path);
        if (!fs.existsSync(fullPath)) return res.status(404).send('File missing on disk');
        
        if (req.query.download === '1') {
            res.download(fullPath);
        } else {
            res.sendFile(fullPath);
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.post('/:id/update', (req, res) => {
    try {
        db.updateMaterial(req.params.id, { title: req.body.title });
        res.redirect(`/material/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating material');
    }
});

router.post('/:id/status', (req, res) => {
    try {
        db.updateMaterialStatus(req.params.id, req.body.status);
        res.redirect(`/material/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating status');
    }
});

router.post('/:id/delete', (req, res) => {
    try {
        const material = db.getMaterialById(req.params.id);
        if (material) {
            const chapterId = material.chapter_id;
            db.deleteMaterial(req.params.id);
            res.redirect(`/chapters/${chapterId}`);
        } else {
            res.redirect('/');
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting material');
    }
});

router.post('/:id/revise', (req, res) => {
    try {
        db.markMaterialRevised(req.params.id);
        const redirectUrl = req.body.redirect_url || `/material/${req.params.id}`;
        res.redirect(redirectUrl);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error revising material');
    }
});

module.exports = router;
