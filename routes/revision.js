const express = require('express');
const router = express.Router();
const db = require('../db/queries');

router.get('/', (req, res) => {
    try {
        const settings = db.getAllSettings();
        const intervalDays = parseInt(settings.revision_interval_days) || 7;
        
        const materials = db.getAllCompletedMaterials(intervalDays);
        const stats = db.getRevisionStats(intervalDays);
        
        res.render('revision', {
            siteName: settings.site_name,
            materials,
            stats,
            intervalDays,
            currentPath: req.originalUrl
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
