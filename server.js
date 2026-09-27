const express = require('express');
const path = require('path');
const fs = require('fs');

require('./db/init'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'database', 'uploads')));

// Routes
app.use('/', require('./routes/home'));
app.use('/chapters', require('./routes/chapters'));
app.use('/materials', require('./routes/materials'));
app.use('/material', require('./routes/materials'));
app.use('/newspaper', require('./routes/newspaper'));
app.use('/notes', require('./routes/notes'));
app.use('/revision', require('./routes/revision'));
app.use('/settings', require('./routes/settings'));
app.use('/api', require('./routes/home'));

// 404 handler
app.use((req, res, next) => {
    res.status(404).send('Not Found');
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
