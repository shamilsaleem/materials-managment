# 📚 Study Material Management System

A personal study material management system for exam preparation. Manage chapters, study materials (PDF, images, videos, text notes), daily newspaper PDFs, and track revision progress. Features a modern black & white responsive design with dark mode.

---

## ✨ Features

- Chapter management (add, rename, delete)
- Study material uploads (PDF, image, video, text notes) with previews
- Material status tracking (Not Opened, Learning, Completed)
- Spaced revision system with configurable intervals
- Daily newspaper PDF storage with calendar view
- Multiple notes per material and newspaper day
- Search and sort materials by title, date, or status
- Dark mode toggle with preference persistence
- Responsive design (mobile, tablet, desktop)
- Database backup, restore, and reset
- Customizable site name (exam goal)
- No external database daemon required (SQLite)

---

## 📸 Screenshots

*Screenshots coming soon*

---

## 📋 Prerequisites

- Node.js 18 or higher
- npm

---

## 🚀 Installation

```bash
git clone <repository-url>
cd materials-managment
npm install
```

---

## 💻 Usage

```bash
npm start
```
Then open http://localhost:3000 in your browser.

For development with auto-reload:
```bash
npm run dev
```

---

## 🗄️ Data Storage

All data is stored in the `database/` directory:
- `database/app.db` - SQLite database file
- `database/uploads/materials/` - Uploaded study materials
- `database/uploads/newspapers/` - Uploaded newspaper PDFs

This directory is created automatically on first run.

---

## 🔄 Backup & Restore

- Go to Settings > Advanced
- **Backup**: Click "Download Backup" to download a ZIP of all data
- **Restore**: Upload a previously downloaded backup ZIP
- **Delete**: Remove all data and start fresh

---

## ⚙️ Autostart on Boot

### Windows

#### Option 1: Startup Folder
1. Press `Win + R`, type `shell:startup`, press Enter
2. Create a file `study-materials.bat` with:
   ```batch
   @echo off
   cd /d "C:\path\to\materials-managment"
   start /min node server.js
   ```
3. Replace the path with your actual installation path

#### Option 2: Task Scheduler
1. Open Task Scheduler
2. Create Basic Task → Name: "Study Materials"
3. Trigger: "When the computer starts" or "When I log on"
4. Action: Start a program
   - Program: `node`
   - Arguments: `server.js`
   - Start in: `C:\path\to\materials-managment`
5. Check "Run with highest privileges" if needed

---

### macOS

Create a Launch Agent plist file:
```bash
cat > ~/Library/LaunchAgents/com.studymaterials.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.studymaterials</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/local/bin/node</string>
    <string>server.js</string>
  </array>
  <key>WorkingDirectory</key>
  <string>/path/to/materials-managment</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>/tmp/studymaterials.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/studymaterials-error.log</string>
</dict>
</plist>
EOF
```

Then load it:
```bash
launchctl load ~/Library/LaunchAgents/com.studymaterials.plist
```

Update the paths to match your installation. Use `which node` to find your Node.js path.

---

### Linux (systemd)

Create a systemd user service:
```bash
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/study-materials.service << 'EOF'
[Unit]
Description=Study Material Management System
After=network.target

[Service]
Type=simple
WorkingDirectory=/path/to/materials-managment
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=default.target
EOF
```

Enable and start:
```bash
systemctl --user enable study-materials
systemctl --user start study-materials
systemctl --user status study-materials
```

Update the `WorkingDirectory` and `ExecStart` paths. Use `which node` to find your Node.js path.

To enable lingering (so the service starts even before you log in):
```bash
sudo loginctl enable-linger $USER
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express.js | Web framework |
| EJS | Template engine |
| SQLite (better-sqlite3) | Database |
| Multer | File uploads |
| Archiver / ADM-ZIP | Backup & restore |

---

## 📄 License

MIT

---

## 👤 Author

Made with ❤️ by [Shamil Saleem](https://shamilsaleem.eu.org/)
