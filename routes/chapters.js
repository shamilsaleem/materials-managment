const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { getRevisionStatus } = require('../utils/helpers');

router.post('/add', (req, res) => {
    try {
        if (req.body.name) {
            db.createChapter(req.body.name);
        }
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error creating chapter');
    }
});

router.post('/:id/rename', (req, res) => {
    try {
        if (req.body.name) {
            db.renameChapter(req.params.id, req.body.name);
        }
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error renaming chapter');
    }
});

router.post('/:id/delete', (req, res) => {
    try {
        db.deleteChapter(req.params.id);
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting chapter');
    }
});

router.get('/:id', (req, res) => {
    try {
        const chapterId = req.params.id;
        const chapter = db.getChapterById(chapterId);
        
        if (!chapter) return res.status(404).send('Chapter not found');
        
        const search = req.query.search || '';
        const sort = req.query.sort || 'date';
        const order = req.query.order || 'desc';
        
        const materials = db.getMaterialsByChapter(chapterId, { search, sort, order });
        const settings = db.getAllSettings();
        const intervalDays = parseInt(settings.revision_interval_days) || 7;
        
        materials.forEach(m => {
            m.revisionStatus = getRevisionStatus(m, intervalDays);
        });
        
        res.render('chapter', {
            siteName: settings.site_name,
            chapter,
            materials,
            search,
            sort,
            order,
            currentPath: req.originalUrl
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
