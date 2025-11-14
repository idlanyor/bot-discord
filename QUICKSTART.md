# ⚡ Quick Start - Werewolf Discord Bot

Panduan cepat untuk menjalankan bot dalam 5 menit!

## 🚀 Langkah Cepat

### 1. Setup Discord Bot (2 menit)

1. **Buat Bot:**
   - Buka [Discord Developer Portal](https://discord.com/developers/applications)
   - New Application → Add Bot
   - **Copy Token** (simpan untuk langkah 3)

2. **Aktifkan Intents (PENTING!):**
   - Di halaman Bot, scroll ke "Privileged Gateway Intents"
   - ✅ Aktifkan **SERVER MEMBERS INTENT**
   - ✅ Aktifkan **MESSAGE CONTENT INTENT**
   - Save Changes

3. **Invite Bot:**
   - OAuth2 → URL Generator
   - Scopes: `bot` + `applications.commands`
   - Permissions: Send Messages, Embed Links, Attach Files
   - Copy URL dan invite ke server

### 2. Install & Run (3 menit)

```bash
# 1. Clone & Install
git clone <repo-url>
cd werewolf-discord-bot
npm install

# 2. Setup Environment
cp .env.example .env
# Edit .env dan masukkan DISCORD_TOKEN

# 3. Install Canvas (Ubuntu/Debian)
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# 4. Run Bot
npm start
```

### 3. Test Bot

Di Discord:
```
ww bantuan    # Lihat semua commands
ww buat       # Buat game baru
ww gabung     # Join game
```

## 🔧 Fix Common Issues

### "Used disallowed intents"
- Aktifkan SERVER MEMBERS INTENT & MESSAGE CONTENT INTENT di Discord Developer Portal

### "Cannot find module 'canvas'"
```bash
# Ubuntu/Debian
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# macOS
brew install pkg-config cairo pango libpng jpeg giflib librsvg

# Then reinstall
rm -rf node_modules && npm install
```

### Bot tidak merespons
- Cek bot online di Discord
- Pastikan bot punya permission "Send Messages"
- Cek prefix benar (`ww`)

## 🎮 Basic Commands

| Command | Deskripsi |
|---------|----------|
| `ww buat` | Buat game baru |
| `ww gabung` | Join game |
| `ww mulai` | Start game (host only) |
| `ww vote @user` | Vote pemain |
| `ww status` | Lihat status game |
| `ww bantuan` | Help menu |

## 📁 File Penting

- `.env` - Konfigurasi bot (token, settings)
- `logs/` - Log files
- `commands/` - Semua commands
- `game/` - Logic permainan

---

**Bot siap! Untuk panduan lengkap, baca [SETUP.md](SETUP.md) dan [README.md](README.md)** 🐺