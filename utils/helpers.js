const fs = require('fs');
const path = require('path');

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getRevisionStatus(material, intervalDays) {
    if (material.status !== 'completed') return null;
    if (material.revision_count === 0) return 'need_revision';

    const revisedAt = new Date(material.last_revised_at + 'Z');
    const now = new Date();
    const diffDays = (now - revisedAt) / (1000 * 60 * 60 * 24);

    if (diffDays >= intervalDays) {
        return 'due';
    }
    return 'recently_revised';
}

function getDaysInMonth(year, month) {
    const date = new Date(year, month - 1, 1);
    const days = [];
    while (date.getMonth() === month - 1) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        days.push(`${yyyy}-${mm}-${dd}`);
        date.setDate(date.getDate() + 1);
    }
    return days;
}

function getFileExtension(filename) {
    return filename.substring(filename.lastIndexOf('.')).toLowerCase();
}

function getMimeType(type) {
    switch (type) {
        case 'pdf': return 'application/pdf';
        case 'image': return 'image/*';
        case 'video': return 'video/*';
        case 'text': return 'text/plain';
        default: return 'application/octet-stream';
    }
}

function getFolderSize(folderPath) {
    if (!fs.existsSync(folderPath)) {
        return '0B';
    }

    let totalSize = 0;

    function walk(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);

            if (entry.isDirectory()) {
                walk(fullPath);
            } else if (entry.isFile()) {
                totalSize += fs.statSync(fullPath).size;
            }
        }
    }

    walk(folderPath);

    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = totalSize;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }

    return `${size.toFixed(size < 10 && unitIndex > 0 ? 2 : 1)}${units[unitIndex]}`;
}

module.exports = {
    formatDate, formatDateTime, getRevisionStatus, getDaysInMonth, getFileExtension, getMimeType, getFolderSize
};
