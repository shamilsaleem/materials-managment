const express = require('express');
const router = express.Router();
const db = require('../db/queries');

router.post('/add', (req, res) => {
    try {
        const { parent_type, parent_id, title, content, redirect_url } = req.body;
        db.createNote({ parent_type, parent_id, title, content });
        res.redirect(redirect_url || '/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding note');
    }
});

router.post('/:id/update', (req, res) => {
    try {
        const { title, content, redirect_url } = req.body;
        db.updateNote(req.params.id, { title, content });
        res.redirect(redirect_url || '/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating note');
    }
});

router.post('/:id/delete', (req, res) => {
    try {
        const { redirect_url } = req.body;
        db.deleteNote(req.params.id);
        res.redirect(redirect_url || '/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting note');
    }
});

module.exports = router;
