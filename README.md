# 🐺 Advanced Discord Bot - Werewolf, Moderation & Welcome System

Bot Discord canggih dengan permainan Werewolf, sistem moderasi otomatis, welcome/leave system yang menarik, dan tracking aktivitas mencurigakan.

## 📋 Daftar Isi

- [Fitur Utama](#-fitur-utama)
- [Instalasi](#-instalasi)
- [Konfigurasi](#-konfigurasi)
- [Perintah Bot](#-perintah-bot)
- [Sistem Moderasi](#-sistem-moderasi)
- [Welcome & Leave System](#-welcome--leave-system)
- [Cara Bermain Werewolf](#-cara-bermain-werewolf)
- [Peran dalam Game](#-peran-dalam-game)
- [Aturan Permainan](#-aturan-permainan)
- [Database Schema](#-database-schema)
- [Troubleshooting](#-troubleshooting)
- [Kontribusi](#-kontribusi)

## ✨ Fitur Utama

### 🎨 Welcome & Leave System
- **Welcome Cards**: Kartu selamat datang yang menarik dengan avatar, username, dan info server
- **Leave Cards**: Kartu perpisahan dengan durasi keanggotaan dan statistik server
- **Interactive Buttons**: Tombol untuk rules, roles, help, verify, dan report
- **Customizable Messages**: Pesan welcome/leave yang dapat disesuaikan
- **Auto Role**: Pemberian role otomatis untuk member baru
- **DM Welcome**: Opsi mengirim pesan welcome via DM

### 🛡️ Sistem Moderasi
- **Basic Commands**: kick, ban, mute, warn, clear
- **Auto-Moderation**: Tindakan otomatis berdasarkan jumlah peringatan
- **Banned Words Filter**: Filter kata-kata terlarang dengan wildcard support
- **Moderation Logging**: Pencatatan semua tindakan moderasi
- **Permission Validation**: Validasi izin untuk setiap command
- **DM Notifications**: Notifikasi DM untuk pengguna yang terkena tindakan

### 📊 Activity Tracking
- **Suspicious Activity Detection**: Deteksi aktivitas mencurigakan
- **Mass Join Detection**: Deteksi bergabung massal
- **Quick Leave Detection**: Deteksi keluar cepat
- **Spam Detection**: Deteksi spam pesan
- **Comprehensive Logging**: Log aktivitas lengkap

### 🎮 Werewolf Game
- **Multi-server Support**: Bot dapat menjalankan game di multiple server secara bersamaan
- **10 Peran Unik**: Warga, Werewolf, Alpha, Guardian, Seer, Sorcerer, Tanner, Witch, Hunter, Necromancer
- **Sistem Fase Lengkap**: Pagi, Diskusi, Voting, dan Malam dengan timer otomatis
- **Voting System**: Sistem voting yang adil dengan penanganan seri
- **Kemampuan Khusus**: Setiap peran memiliki kemampuan unik yang dapat digunakan

### 🖼️ Visual
- **Gambar Interaktif**: Gambar status game, hasil voting, fase malam, dan hasil pagi
- **Canvas API**: Menggunakan Canvas untuk menghasilkan gambar real-time
- **UI Modern**: Embed Discord yang menarik dan informatif
- **Canvafy Integration**: Kartu welcome/leave yang menarik

### 🛡️ Sistem
- **Error Handling**: Sistem penanganan error yang komprehensif
- **Logging**: Log aktivitas dan error dengan rotasi otomatis
- **Cooldown System**: Mencegah spam command
- **Permission System**: Kontrol akses untuk command tertentu
- **SQLite Database**: Penyimpanan konfigurasi dan log yang efisien

### 🇮🇩 Bahasa Indonesia
- **Interface Lengkap**: Semua pesan dan command dalam Bahasa Indonesia
- **Alias Command**: Multiple alias untuk setiap command
- **Help System**: Bantuan lengkap dalam Bahasa Indonesia

## 🚀 Instalasi

### ⚡ Quick Start
Untuk instalasi cepat (5 menit), ikuti [QUICKSTART.md](QUICKSTART.md)

### 📖 Setup Lengkap
Untuk panduan instalasi detail, troubleshooting, dan deployment, baca [SETUP.md](SETUP.md)

### Ringkasan Singkat
1. **Buat Discord Bot** di [Developer Portal](https://discord.com/developers/applications)
2. **Aktifkan Intents** (SERVER MEMBERS & MESSAGE CONTENT)
3. **Clone & Install**: `git clone <repo> && cd advanced-discord-bot && npm install`
4. **Setup Environment**: `cp .env.example .env` (isi DISCORD_TOKEN)
5. **Install Dependencies**: 
   ```bash
   npm install discord.js sqlite3 canvafy canvas winston
   ```
6. **Install Canvas Dependencies** (lihat SETUP.md untuk OS Anda)
7. **Run**: `npm start`

⚠️ **Penting**: Jika mendapat error "Used disallowed intents", aktifkan Privileged Gateway Intents di Discord Developer Portal!

### Dependencies Utama
- **discord.js**: Library Discord untuk Node.js
- **sqlite3**: Database untuk menyimpan konfigurasi dan log
- **canvafy**: Library untuk membuat welcome/leave cards
- **canvas**: Library untuk generating gambar game
- **winston**: Library untuk logging sistem

## ⚙️ Konfigurasi

### Environment Variables

| Variable | Deskripsi | Default |
|----------|-----------|----------|
| `DISCORD_TOKEN` | Token bot Discord | Required |
| `PREFIX` | Prefix untuk command (legacy) | `ww` |
| `MOD_PREFIX` | Prefix untuk command moderasi | `!` |

### 🔧 Dual Prefix System

Bot menggunakan sistem dual prefix untuk memisahkan fungsi game dan moderasi:

#### **Prefix Game Werewolf: `ww`**
- Semua perintah yang berkaitan dengan permainan werewolf
- Contoh: `ww buat`, `ww gabung`, `ww vote`, `ww bunuh`

#### **Prefix Moderasi: `!`**
- Semua perintah moderasi dan administrasi server
- Contoh: `!ban`, `!kick`, `!mute`, `!config`

#### **Validasi Prefix Otomatis**
- Bot akan memberikan pesan bantuan jika menggunakan prefix yang salah
- Contoh: Menggunakan `ww ban` akan menyarankan `!ban`
- Contoh: Menggunakan `!buat` akan menyarankan `ww buat`

#### **Migrasi dari Sistem Lama**
- Perintah moderasi yang sebelumnya menggunakan `ww` sekarang menggunakan `!`
- Perintah game werewolf tetap menggunakan `ww`
- Sistem lama masih kompatibel dengan validasi otomatis

### Game Settings

Game settings dapat dikonfigurasi di `game/WerewolfGame.js`:

```javascript
this.gameSettings = {
    minPlayers: 5,        // Minimum pemain untuk memulai
    maxPlayers: 20,       // Maximum pemain
    discussionTime: 120000, // Waktu diskusi (ms)
    votingTime: 60000,    // Waktu voting (ms)
    nightTime: 60000      // Waktu malam (ms)
};
```

## 🎯 Perintah Bot

### Perintah Game Dasar

| Perintah | Alias | Deskripsi |
|----------|-------|----------|
| `ww buat` | `create`, `new` | Membuat game baru |
| `ww gabung` | `join`, `masuk` | Bergabung ke game |
| `ww keluar` | `leave`, `quit` | Keluar dari game |
| `ww mulai` | `start`, `begin` | Memulai game (host only) |
| `ww akhiri` | `end`, `stop` | Mengakhiri game (host/admin) |
| `ww status` | `info`, `game` | Melihat status game |

### Perintah Gameplay

| Perintah | Alias | Deskripsi |
|----------|-------|----------|
| `ww vote @pemain` | `pilih` | Memberikan suara |
| `ww unvote` | `batal` | Membatalkan suara |
| `ww bunuh @pemain` | `kill` | Werewolf membunuh (malam) |
| `ww lihat @pemain` | `see` | Seer melihat peran (malam) |
| `ww lindungi @pemain` | `protect` | Guardian melindungi (malam) |
| `ww obat @pemain` | `heal` | Witch menyembuhkan (malam) |
| `ww racun @pemain` | `poison` | Witch meracuni (malam) |

### Perintah Kemampuan Khusus

| Perintah | Alias | Deskripsi |
|----------|-------|----------|
| `ww tembak @pemain` | `shoot` | Hunter menembak setelah mati |
| `ww hidupkan @pemain` | `revive` | Necromancer menghidupkan |

### Perintah Bantuan

| Perintah | Alias | Deskripsi |
|----------|-------|----------|
| `ww bantuan` | `help` | Menampilkan bantuan |
| `ww aturan` | `rules` | Menampilkan aturan game |
| `ww peran` | `roles` | Menampilkan daftar peran |
| `ww stats` | `statistik` | Statistik sistem (admin) |

## 🛡️ Sistem Moderasi

### Perintah Moderasi Dasar

| Perintah | Deskripsi | Permission |
|----------|-----------|------------|
| `!kick <user> [reason]` | Kick member dari server | Kick Members |
| `!ban <user> [reason]` | Ban member dari server | Ban Members |
| `!mute <user> [duration]` | Mute member (default: 10 menit) | Manage Roles |
| `!warn <user> <reason>` | Beri peringatan kepada member | Kick Members |
| `!clear <amount> [user]` | Hapus pesan secara massal | Manage Messages |

### Perintah Admin Moderasi

| Perintah | Deskripsi | Permission |
|----------|-----------|------------|
| `!config` | Menu konfigurasi server | Administrator |
| `!warnings <user>` | Lihat/kelola peringatan member | Kick Members |
| `!bannedwords` | Kelola kata-kata terlarang | Administrator |
| `!modlog [user] [action]` | Lihat log moderasi | Kick Members |
| `!automod` | Kelola auto-moderasi | Administrator |

### Auto-Moderation Settings
- **Auto-Mute**: 3 warnings → 10 minutes mute
- **Auto-Kick**: 5 warnings → kick dari server
- **Auto-Ban**: 7 warnings → ban dari server
- **Banned Words**: Filter otomatis kata terlarang
- **Suspicious Activity**: Deteksi aktivitas mencurigakan

### Fitur Logging
- Semua tindakan moderasi dicatat ke database
- Log dapat dilihat dengan command `!modlog`
- Filter berdasarkan user, action, atau waktu
- Statistik moderasi 7 hari terakhir
- Otomatis kirim log ke channel modlog (jika dikonfigurasi)

## 🎨 Welcome & Leave System

### Fitur Welcome System
- **Welcome Cards**: Kartu selamat datang dengan Canvafy
- **Custom Messages**: Pesan yang dapat disesuaikan
- **Interactive Buttons**: Tombol rules, roles, help, verify, report
- **Auto Role**: Pemberian role otomatis
- **DM Welcome**: Kirim pesan welcome via DM
- **Channel Configuration**: Set channel khusus welcome

### Fitur Leave System
- **Leave Cards**: Kartu perpisahan dengan durasi membership
- **Server Stats**: Tampilkan statistik server
- **Custom Messages**: Pesan leave yang dapat disesuaikan
- **Channel Configuration**: Set channel khusus leave

### Konfigurasi Welcome/Leave
Gunakan command `!config` untuk mengatur:
1. **Enable/Disable System**: Aktifkan atau nonaktifkan
2. **Set Channels**: Pilih channel untuk welcome/leave
3. **Custom Messages**: Atur pesan kustom
4. **DM Settings**: Konfigurasi DM welcome
5. **Auto Role**: Set role otomatis untuk member baru
6. **Card Colors**: Atur warna kartu welcome/leave

### Interactive Buttons
- **📋 Rules**: Tampilkan aturan server
- **🎭 Get Roles**: Menu pemilihan role
- **❓ Get Help**: Bantuan dan support
- **✅ Verify**: Verifikasi member
- **🚨 Report**: Laporkan masalah

## 📊 Activity Tracking

### Deteksi Aktivitas Mencurigakan
- **Mass Join**: >5 member bergabung dalam 1 menit
- **Quick Leave**: Member keluar <5 menit setelah bergabung
- **Message Spam**: >5 pesan identik dalam 10 detik
- **Rapid Messaging**: >10 pesan dalam 5 detik

### Sistem Pelaporan
- Aktivitas mencurigakan dilaporkan ke log moderasi
- Notifikasi otomatis ke channel modlog
- Tracking pattern untuk deteksi bot/raid
- Statistik aktivitas mencurigakan

## 🎲 Cara Bermain Werewolf

### 1. Membuat Game
```
ww buat
```
Host dapat mengatur game dan mengundang pemain.

### 2. Bergabung ke Game
```
ww gabung
```
Pemain lain dapat bergabung ke game yang sudah dibuat.

### 3. Memulai Game
```
ww mulai
```
Host memulai game ketika pemain sudah cukup (minimal 5).

### 4. Fase Permainan

#### 🌅 Fase Pagi
- Pengumuman hasil malam
- Pemain yang mati diumumkan
- Transisi otomatis ke fase diskusi

#### ☀️ Fase Diskusi
- Pemain berdiskusi mencari werewolf
- Waktu: 2 menit (default)
- Tidak ada voting pada fase ini

#### 🌆 Fase Voting
- Pemain vote untuk mengeliminasi tersangka
- Gunakan: `ww vote @pemain`
- Bisa membatalkan: `ww unvote`
- Waktu: 1 menit (default)

#### 🌙 Fase Malam
- Peran dengan kemampuan malam beraksi
- Werewolf membunuh: `ww bunuh @pemain`
- Seer melihat peran: `ww lihat @pemain`
- Guardian melindungi: `ww lindungi @pemain`
- Witch menggunakan ramuan: `ww obat/@racun @pemain`
- Waktu: 1 menit (default)

### 5. Kondisi Kemenangan

- **Village menang**: Semua werewolf tereliminasi
- **Werewolf menang**: Jumlah werewolf ≥ jumlah warga
- **Tanner menang**: Tanner berhasil tereliminasi

## 👥 Peran dalam Game

### 🏘️ Tim Village

#### 👨‍🌾 Warga (Villager)
- **Tujuan**: Eliminasi semua werewolf
- **Kemampuan**: Tidak ada kemampuan khusus
- **Strategi**: Analisis perilaku dan voting

#### 🛡️ Guardian
- **Tujuan**: Eliminasi semua werewolf
- **Kemampuan**: Melindungi satu pemain setiap malam
- **Batasan**: Tidak bisa melindungi diri sendiri atau orang yang sama berturut-turut

#### 🔮 Seer
- **Tujuan**: Eliminasi semua werewolf
- **Kemampuan**: Melihat peran pemain lain setiap malam
- **Strategi**: Kumpulkan informasi dan bimbing village

#### 🧙‍♀️ Witch
- **Tujuan**: Eliminasi semua werewolf
- **Kemampuan**: 
  - Ramuan penyembuh (1x per game)
  - Ramuan racun (1x per game)
- **Strategi**: Gunakan ramuan di waktu yang tepat

#### 🏹 Hunter
- **Tujuan**: Eliminasi semua werewolf
- **Kemampuan**: Menembak satu pemain saat mati
- **Strategi**: Target werewolf saat tereliminasi

### 🐺 Tim Werewolf

#### 🐺 Werewolf
- **Tujuan**: Kuasai village (werewolf ≥ warga)
- **Kemampuan**: Membunuh satu pemain setiap malam
- **Strategi**: Koordinasi dengan werewolf lain, menyamar sebagai warga

#### 👑 Alpha Werewolf
- **Tujuan**: Kuasai village
- **Kemampuan**: 
  - Membunuh seperti werewolf biasa
  - Terlihat sebagai warga oleh Seer
- **Strategi**: Pimpin werewolf, hindari deteksi

#### 🔮 Sorcerer
- **Tujuan**: Kuasai village
- **Kemampuan**: Melihat peran pemain seperti Seer
- **Strategi**: Cari Seer dan peran penting village

### ⚖️ Tim Netral

#### 🤡 Tanner
- **Tujuan**: Tereliminasi oleh village
- **Kemampuan**: Menang jika tereliminasi (bukan dibunuh werewolf)
- **Strategi**: Bertingkah mencurigakan agar di-vote

#### 💀 Necromancer
- **Tujuan**: Bertahan hidup
- **Kemampuan**: Menghidupkan satu pemain yang mati (1x per game)
- **Strategi**: Gunakan kemampuan untuk keuntungan maksimal

## 📜 Aturan Permainan

### Aturan Umum
1. **Komunikasi**: Hanya di channel game, tidak boleh DM
2. **Meta-gaming**: Dilarang menggunakan informasi dari luar game
3. **Spam**: Cooldown command untuk mencegah spam
4. **AFK**: Pemain AFK akan di-kick otomatis

### Aturan Voting
1. Setiap pemain hidup punya 1 suara
2. Bisa mengubah vote sebelum waktu habis
3. Tidak bisa vote diri sendiri
4. Jika seri, tidak ada yang tereliminasi

### Aturan Malam
1. Hanya peran dengan kemampuan malam yang bisa beraksi
2. Aksi dilakukan via DM atau command khusus
3. Werewolf berkoordinasi untuk membunuh
4. Guardian tidak bisa melindungi target yang sama berturut-turut

### Aturan Kemampuan Khusus
1. **Hunter**: Hanya bisa menembak saat mati (eliminasi atau dibunuh)
2. **Witch**: Ramuan hanya bisa digunakan 1x per game
3. **Necromancer**: Hanya bisa menghidupkan 1x per game
4. **Tanner**: Menang jika tereliminasi, bukan dibunuh

## 🔧 Troubleshooting

### 🚨 Error Umum

#### "Used disallowed intents"
**Solusi**: Aktifkan Privileged Gateway Intents di Discord Developer Portal
- SERVER MEMBERS INTENT ✅
- MESSAGE CONTENT INTENT ✅

#### "Cannot find module 'canvas'"
**Solusi**: Install Canvas dependencies untuk OS Anda (lihat [SETUP.md](SETUP.md))

#### Bot tidak merespons
**Solusi**: Cek bot online, permissions, dan prefix (`ww`)

### 📖 Panduan Lengkap
Untuk troubleshooting detail, deployment, dan monitoring, baca [SETUP.md](SETUP.md)

### 🆘 Quick Fixes
- **Restart bot**: `npm start`
- **Cek logs**: `tail -f logs/error.log`
- **Cek stats**: `ww stats` (di Discord)
- **Reset game**: `ww akhiri` (host/admin only)

## 📊 Monitoring

### Log Files
Bot menghasilkan log files di folder `logs/`:
- `combined.log`: Semua log aktivitas
- `error.log`: Khusus error logs
- Log rotation otomatis (5MB per file, max 5 files)

### Statistics Command
```
ww stats
```
Menampilkan:
- Game statistics
- Error statistics  
- Memory usage
- System information
- Active games details

## 🗄️ Database Schema

### Server Settings
```sql
CREATE TABLE server_settings (
    guild_id TEXT PRIMARY KEY,
    welcome_enabled INTEGER DEFAULT 0,
    welcome_channel_id TEXT,
    welcome_message TEXT,
    leave_enabled INTEGER DEFAULT 0,
    leave_channel_id TEXT,
    leave_message TEXT,
    welcome_dm_enabled INTEGER DEFAULT 0,
    welcome_dm_message TEXT,
    auto_role_id TEXT,
    welcome_card_color TEXT DEFAULT '#7289da',
    leave_card_color TEXT DEFAULT '#99aab5',
    moderation_enabled INTEGER DEFAULT 1,
    moderator_role_id TEXT,
    dm_on_action INTEGER DEFAULT 1,
    modlog_channel_id TEXT,
    auto_mute_threshold INTEGER DEFAULT 3,
    auto_kick_threshold INTEGER DEFAULT 5,
    auto_ban_threshold INTEGER DEFAULT 7,
    auto_mute_duration INTEGER DEFAULT 600000
);
```

### Moderation Logs
```sql
CREATE TABLE moderation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    action_type TEXT NOT NULL,
    target_user_id TEXT NOT NULL,
    moderator_user_id TEXT NOT NULL,
    reason TEXT,
    timestamp INTEGER NOT NULL,
    additional_info TEXT
);
```

### User Warnings
```sql
CREATE TABLE user_warnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    moderator_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    timestamp INTEGER NOT NULL
);
```

### Banned Words
```sql
CREATE TABLE banned_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    word TEXT NOT NULL,
    added_by TEXT NOT NULL,
    timestamp INTEGER NOT NULL
);
```

### Action Types untuk Moderation Logs
- `kick` - Member di-kick dari server
- `ban` - Member di-ban dari server
- `mute` - Member di-mute
- `warn` - Member diberi peringatan
- `clear` - Pesan dihapus secara massal
- `banned_word` - Pesan dihapus karena kata terlarang
- `auto_mute` - Auto-mute karena terlalu banyak warning
- `auto_kick` - Auto-kick karena terlalu banyak warning
- `auto_ban` - Auto-ban karena terlalu banyak warning
- `suspicious_activity` - Aktivitas mencurigakan terdeteksi
- `settings_reset` - Pengaturan auto-moderasi direset

## 🤝 Kontribusi

### Development Setup
1. Fork repository
2. Clone fork Anda
3. Install dependencies: `npm install`
4. Buat branch baru: `git checkout -b feature/nama-fitur`
5. Commit changes: `git commit -m 'Add: fitur baru'`
6. Push ke branch: `git push origin feature/nama-fitur`
7. Buat Pull Request

### Code Style
- Gunakan ESLint configuration yang disediakan
- Comment dalam Bahasa Indonesia
- Ikuti naming convention yang ada
- Test semua fitur sebelum commit

### Bug Reports
Laporkan bug dengan informasi:
- Langkah reproduksi
- Expected vs actual behavior
- Screenshot jika perlu
- Log error jika ada

## 📄 License

MIT License - lihat file [LICENSE](LICENSE) untuk detail.

## 🙏 Credits

- **Discord.js**: Library Discord untuk Node.js
- **Canvas**: Library untuk generating gambar
- **Winston**: Logging library
- **Community**: Feedback dan testing

---

## 🚨 Catatan Penting

**Jika Anda melihat error "Used disallowed intents" saat menjalankan bot:**

1. Buka [Discord Developer Portal](https://discord.com/developers/applications)
2. Pilih aplikasi bot Anda
3. Klik "Bot" di sidebar kiri
4. Scroll ke "Privileged Gateway Intents"
5. **Aktifkan kedua opsi ini:**
   - ✅ SERVER MEMBERS INTENT
   - ✅ MESSAGE CONTENT INTENT
6. Klik "Save Changes"
7. Restart bot dengan `npm start`

Tanpa mengaktifkan intents ini, bot tidak akan bisa berfungsi!

---

### Bot Permissions
Bot memerlukan permissions berikut untuk berfungsi dengan baik:

#### Permissions Dasar
- **Send Messages**: Mengirim pesan
- **Embed Links**: Mengirim embed
- **Attach Files**: Mengirim file (untuk kartu welcome/leave)
- **Read Message History**: Membaca riwayat pesan
- **Use External Emojis**: Menggunakan emoji eksternal
- **Add Reactions**: Menambah reaksi

#### Permissions Moderasi
- **Manage Messages**: Menghapus pesan (untuk clear command)
- **Kick Members**: Kick member dari server
- **Ban Members**: Ban member dari server
- **Manage Roles**: Memberikan/menghapus role (untuk mute dan auto-role)
- **Manage Channels**: Mengatur channel (untuk konfigurasi)

#### Permissions Opsional
- **Manage Nicknames**: Mengatur nickname member
- **View Audit Log**: Melihat audit log server
- **Manage Server**: Akses penuh untuk konfigurasi

**Selamat menggunakan Advanced Discord Bot! 🐺🛡️🎨**

Untuk bantuan lebih lanjut:
- ⚡ **Setup Cepat**: [QUICKSTART.md](QUICKSTART.md) (5 menit)
- 📖 **Panduan Lengkap**: [SETUP.md](SETUP.md) (instalasi, troubleshooting, deployment)
- ❓ **FAQ**: [FAQ.md](FAQ.md) (pertanyaan yang sering ditanyakan)
- 🤝 **Kontribusi**: [CONTRIBUTING.md](CONTRIBUTING.md) (untuk developer)
- 🎮 **In-Game Help**: `ww bantuan` di Discord
- 🛡️ **Moderation Help**: `!config` untuk pengaturan moderasi
- 🎨 **Welcome Setup**: `!config` untuk pengaturan welcome/leave
- 🐛 **Bug Reports**: GitHub Issues