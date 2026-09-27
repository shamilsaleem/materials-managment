const express = require('express');
const router = express.Router();
const db = require('../db/queries');

router.get('/', (req, res) => {
    try {
        const settings = db.getAllSettings();
        const siteName = settings.site_name;
        const intervalDays = parseInt(settings.revision_interval_days) || 7;
        
        const chapters = db.getAllChapters();
        const revisionStats = db.getRevisionStats(intervalDays);
        
        const now = new Date();
        let currentMonth = Number.parseInt(req.query.month, 10);
        let currentYear = Number.parseInt(req.query.year, 10);
        if (!Number.isInteger(currentMonth)) currentMonth = now.getMonth(); // 0-11
        if (!Number.isInteger(currentYear) || currentYear < 1) currentYear = now.getFullYear();
        while (currentMonth < 0) { currentMonth += 12; currentYear -= 1; }
        while (currentMonth > 11) { currentMonth -= 12; currentYear += 1; }
        
        const rawCalendar = db.getNewspaperCalendar(currentYear, currentMonth + 1);
        const newspaperDates = new Set(rawCalendar.filter(d => d.hasNewspaper).map(d => d.date));
        const noteDates = new Set(rawCalendar.filter(d => d.hasNotes).map(d => d.date));
        
        const firstDay = new Date(currentYear, currentMonth, 1).getDay();
        const adjustedFirst = firstDay === 0 ? 6 : firstDay - 1; // Mon = 0
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const todayStr = new Date().toISOString().split('T')[0];
        
        const days = [];
        for (let i = 0; i < adjustedFirst; i++) {
            days.push({ isEmpty: true });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            days.push({
                isEmpty: false,
                dayOfMonth: d,
                date: dateStr,
                hasNewspaper: newspaperDates.has(dateStr),
                hasNotes: noteDates.has(dateStr),
                isToday: dateStr === todayStr
            });
        }
        
        const calendarData = { days };
        
        res.render('home', {
            siteName,
            chapters,
            revisionStats,
            calendarData,
            currentMonth,
            currentYear,
            currentPath: req.path
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.get('/newspaper/calendar/:year/:month', (req, res) => {
    try {
        const year = parseInt(req.params.year);
        let monthParam = parseInt(req.params.month);
        // Normalize: if 0-11, add 1 for DB query
        let queryMonth = monthParam >= 0 && monthParam <= 11 ? monthParam + 1 : monthParam;
        
        const calendarData = db.getNewspaperCalendar(year, queryMonth);
        const daysWithNewspaper = calendarData.filter(d => d.hasNewspaper).map(d => d.date);
        const daysWithNotes = calendarData.filter(d => d.hasNotes).map(d => d.date);
        
        res.json({ year, month: monthParam, daysWithNewspaper, daysWithNotes });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
});

module.exports = router;
