# 🛠️ Setup Guide - Werewolf Discord Bot

Panduan lengkap untuk mengatur dan menjalankan Werewolf Discord Bot.

## 📋 Prasyarat

### Software Requirements
- **Node.js** v16.0.0 atau lebih tinggi
- **npm** atau **yarn**
- **Git** (untuk cloning repository)

### Discord Requirements
- Discord account
- Server Discord untuk testing
- Discord Developer Application

## 🤖 Membuat Discord Bot

### 1. Buat Discord Application

1. Kunjungi [Discord Developer Portal](https://discord.com/developers/applications)
2. Klik **"New Application"**
3. Beri nama aplikasi (contoh: "Werewolf Bot")
4. Klik **"Create"**

### 2. Setup Bot

1. Di sidebar kiri, klik **"Bot"**
2. Klik **"Add Bot"** → **"Yes, do it!"**
3. **Salin Token** (klik "Copy" di bagian Token)
   - ⚠️ **JANGAN BAGIKAN TOKEN INI!**
   - Token ini akan digunakan di file `.env`

### 3. Konfigurasi Bot Permissions

#### Privileged Gateway Intents (PENTING!)
Di halaman Bot, scroll ke bawah ke bagian **"Privileged Gateway Intents"**:

✅ **SERVER MEMBERS INTENT** - Aktifkan (ON)
✅ **MESSAGE CONTENT INTENT** - Aktifkan (ON)

⚠️ **Tanpa mengaktifkan intents ini, bot akan gagal login dengan error "Used disallowed intents"**

#### Bot Permissions
Di bagian **"Bot Permissions"**, pilih:
- ✅ Send Messages
- ✅ Use Slash Commands
- ✅ Embed Links
- ✅ Attach Files
- ✅ Read Message History
- ✅ Add Reactions
- ✅ Use External Emojis
- ✅ Manage Messages (untuk menghapus pesan game)

### 4. Invite Bot ke Server

1. Di sidebar kiri, klik **"OAuth2"** → **"URL Generator"**
2. Di **"Scopes"**, pilih:
   - ✅ `bot`
   - ✅ `applications.commands`
3. Di **"Bot Permissions"**, pilih permissions yang sama seperti di atas
4. **Copy URL** yang dihasilkan
5. Buka URL di browser dan invite bot ke server Anda

## 💻 Instalasi Bot

### 1. Clone Repository
```bash
git clone <repository-url>
cd werewolf-discord-bot
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Install Canvas Dependencies

#### Ubuntu/Debian:
```bash
sudo apt-get update
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

#### CentOS/RHEL/Fedora:
```bash
sudo yum groupinstall "Development Tools"
sudo yum install cairo-devel pango-devel libjpeg-turbo-devel giflib-devel librsvg2-devel
```

#### macOS:
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
```

#### Windows:
- Download dan install [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2019)
- Install [Python 2.7](https://www.python.org/downloads/)
- Jalankan: `npm install --global --production windows-build-tools`

### 4. Konfigurasi Environment

1. **Copy template konfigurasi:**
   ```bash
   cp .env.example .env
   ```

2. **Edit file `.env`:**
   ```env
   # Discord Bot Token (WAJIB)
   DISCORD_TOKEN=your_bot_token_here
   
   # Bot Command Prefix (Opsional)
   PREFIX=ww
   
   # Game Settings (Opsional)
   MIN_PLAYERS=5
   MAX_PLAYERS=20
   DISCUSSION_TIME=120
   VOTING_TIME=60
   NIGHT_TIME=60
   
   # Development (Opsional)
   DEBUG=false
   OWNER_ID=your_discord_user_id
   ```

3. **Ganti `your_bot_token_here`** dengan token bot yang Anda salin dari Discord Developer Portal

### 5. Test Installation

```bash
# Test dependencies
node -e "console.log('Node.js:', process.version)"
npm -v

# Test Canvas
node -e "const Canvas = require('canvas'); console.log('Canvas OK')"

# Test Discord.js
node -e "const Discord = require('discord.js'); console.log('Discord.js OK')"
```

## 🚀 Menjalankan Bot

### Development Mode
```bash
npm run dev
```
- Menggunakan nodemon untuk auto-restart
- Cocok untuk development dan testing

### Production Mode
```bash
npm start
```
- Menjalankan bot langsung dengan Node.js
- Cocok untuk production deployment

### Dengan PM2 (Recommended untuk Production)
```bash
# Install PM2
npm install -g pm2

# Start bot dengan PM2
pm2 start index.js --name "werewolf-bot"

# Monitor bot
pm2 monit

# Restart bot
pm2 restart werewolf-bot

# Stop bot
pm2 stop werewolf-bot
```

## ✅ Verifikasi Setup

### 1. Bot Online
Setelah menjalankan bot, Anda harus melihat:
```
info: Bot is ready! Logged in as YourBotName#1234
info: Serving 1 guilds with 10 users
```

### 2. Test Commands
Di Discord server, coba:
```
ww bantuan
```
Bot harus merespons dengan menu bantuan.

### 3. Test Game Creation
```
ww buat
```
Bot harus membuat game baru dan menampilkan embed.

## 🔧 Troubleshooting

### Error: "Used disallowed intents"
**Solusi:**
1. Buka [Discord Developer Portal](https://discord.com/developers/applications)
2. Pilih aplikasi bot Anda
3. Klik **"Bot"** di sidebar
4. Scroll ke **"Privileged Gateway Intents"**
5. Aktifkan **"SERVER MEMBERS INTENT"** dan **"MESSAGE CONTENT INTENT"**
6. Klik **"Save Changes"**
7. Restart bot

### Error: "Cannot find module 'canvas'"
**Solusi:**
1. Install Canvas dependencies (lihat bagian instalasi di atas)
2. Hapus node_modules: `rm -rf node_modules`
3. Install ulang: `npm install`

### Bot tidak merespons commands
**Solusi:**
1. Pastikan bot online (status hijau di Discord)
2. Cek permissions bot di channel
3. Pastikan prefix benar (default: `ww`)
4. Cek logs untuk error

### Error: "Missing Access"
**Solusi:**
1. Invite ulang bot dengan permissions yang benar
2. Cek role bot di server settings
3. Pastikan bot punya permission "Send Messages" di channel

### Canvas/Image generation error
**Solusi:**
1. Install Canvas dependencies yang hilang
2. Restart bot setelah install dependencies
3. Cek logs untuk error spesifik

### Memory issues
**Solusi:**
1. Monitor memory usage: `ww stats`
2. Restart bot secara berkala
3. Gunakan PM2 untuk auto-restart

## 📊 Monitoring

### Logs
Bot menghasilkan logs di folder `logs/`:
- `combined.log` - Semua aktivitas
- `error.log` - Khusus errors

### Statistics
Gunakan command `ww stats` untuk melihat:
- Memory usage
- Active games
- Error statistics
- System information

### Health Check
```bash
# Cek status bot
pm2 status werewolf-bot

# Cek logs real-time
pm2 logs werewolf-bot --lines 50

# Cek memory usage
pm2 monit
```

## 🔒 Security

### Environment Variables
- **JANGAN** commit file `.env` ke repository
- Gunakan environment variables untuk production
- Rotate bot token secara berkala

### Permissions
- Berikan bot hanya permissions yang diperlukan
- Jangan berikan Administrator permission
- Monitor aktivitas bot secara berkala

### Rate Limiting
- Bot sudah memiliki built-in rate limiting
- Monitor untuk spam atau abuse
- Gunakan cooldown commands

## 🚀 Deployment

### VPS/Server
1. Setup server dengan Node.js
2. Clone repository
3. Install dependencies
4. Setup PM2
5. Configure firewall jika perlu
6. Setup monitoring

### Docker (Opsional)
```dockerfile
FROM node:16-alpine

# Install Canvas dependencies
RUN apk add --no-cache \
    build-base \
    cairo-dev \
    pango-dev \
    jpeg-dev \
    giflib-dev \
    librsvg-dev

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

CMD ["npm", "start"]
```

### Heroku
1. Install Heroku CLI
2. Create Heroku app
3. Add buildpacks:
   ```bash
   heroku buildpacks:add --index 1 https://github.com/Scalingo/nodejs-buildpack.git
   heroku buildpacks:add --index 2 https://github.com/mojodna/heroku-buildpack-cairo.git
   ```
4. Set environment variables
5. Deploy

## 📞 Support

Jika mengalami masalah:
1. Cek troubleshooting guide di atas
2. Cek logs untuk error messages
3. Buat issue di GitHub repository
4. Join Discord server untuk bantuan

---

**Selamat! Bot Werewolf Anda siap digunakan! 🐺🎮**