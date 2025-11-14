# ❓ Frequently Asked Questions (FAQ)

Pertanyaan yang sering ditanyakan tentang Werewolf Discord Bot.

## 🚀 Setup & Installation

### Q: Bot saya tidak bisa login, error "Used disallowed intents"
**A:** Anda perlu mengaktifkan Privileged Gateway Intents di Discord Developer Portal:
1. Buka [Discord Developer Portal](https://discord.com/developers/applications)
2. Pilih aplikasi bot Anda → Bot
3. Scroll ke "Privileged Gateway Intents"
4. Aktifkan **SERVER MEMBERS INTENT** dan **MESSAGE CONTENT INTENT**
5. Save Changes dan restart bot

### Q: Error "Cannot find module 'canvas'"
**A:** Anda perlu install Canvas dependencies:
```bash
# Ubuntu/Debian
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# macOS
brew install pkg-config cairo pango libpng jpeg giflib librsvg

# Kemudian reinstall
rm -rf node_modules && npm install
```

### Q: Bot online tapi tidak merespons commands
**A:** Cek hal-hal berikut:
- Bot punya permission "Send Messages" di channel
- Prefix benar (default: `ww`)
- Tidak ada typo di command
- Bot tidak sedang maintenance

### Q: Bagaimana cara mengubah prefix bot?
**A:** Edit file `.env` dan ubah nilai `PREFIX`:
```env
PREFIX=werewolf
```
Kemudian restart bot.

## 🎮 Gameplay

### Q: Berapa minimum pemain untuk memulai game?
**A:** Minimum 5 pemain. Anda bisa mengubah ini di file `.env`:
```env
MIN_PLAYERS=3
```

### Q: Bagaimana cara bergabung ke game yang sudah ada?
**A:** Gunakan command `ww gabung` di channel yang sama dengan game.

### Q: Bisa main di multiple server sekaligus?
**A:** Ya! Bot mendukung multiple games di server yang berbeda secara bersamaan.

### Q: Bagaimana cara melihat peran saya?
**A:** Bot akan mengirim DM dengan informasi peran Anda saat game dimulai. Jika tidak terima DM, cek setting privacy Discord Anda.

### Q: Apa yang terjadi jika saya AFK saat game?
**A:** Pemain AFK akan di-kick otomatis setelah beberapa fase tidak aktif.

### Q: Bagaimana cara vote?
**A:** Gunakan `ww vote @namauser` saat fase voting. Anda bisa mengubah vote dengan `ww unvote` kemudian vote lagi.

## 🖼️ Gambar & Visual

### Q: Gambar tidak muncul saat game
**A:** Pastikan:
- Canvas dependencies terinstall dengan benar
- Bot punya permission "Attach Files"
- Tidak ada error di logs (`tail -f logs/error.log`)

### Q: Bisa customize gambar game?
**A:** Ya, edit file `utils/ImageGenerator.js` untuk mengubah style, warna, atau layout gambar.

### Q: Gambar loading lama
**A:** Ini normal untuk gambar pertama karena Canvas perlu initialize. Gambar selanjutnya akan lebih cepat.

## 🛠️ Technical

### Q: Bagaimana cara melihat logs?
**A:** Logs tersimpan di folder `logs/`:
```bash
# Lihat error logs
tail -f logs/error.log

# Lihat semua logs
tail -f logs/combined.log
```

### Q: Bot menggunakan memory terlalu banyak
**A:** 
- Gunakan `ww stats` untuk monitor memory
- Restart bot secara berkala
- Gunakan PM2 untuk auto-restart: `pm2 start index.js --name werewolf-bot`

### Q: Bagaimana cara backup data game?
**A:** Bot tidak menyimpan data permanen. Semua data game hilang saat restart. Ini by design untuk privacy.

### Q: Bisa deploy ke Heroku?
**A:** Ya, tapi perlu setup buildpack untuk Canvas:
```bash
heroku buildpacks:add --index 1 https://github.com/Scalingo/nodejs-buildpack.git
heroku buildpacks:add --index 2 https://github.com/mojodna/heroku-buildpack-cairo.git
```

## 🎯 Commands

### Q: Daftar lengkap commands apa saja?
**A:** Gunakan `ww bantuan` untuk melihat semua commands. Commands utama:
- `ww buat` - Buat game
- `ww gabung` - Join game
- `ww mulai` - Start game (host only)
- `ww vote @user` - Vote pemain
- `ww status` - Lihat status game

### Q: Command tidak ditemukan
**A:** 
- Cek spelling dan prefix
- Gunakan `ww bantuan` untuk melihat commands yang tersedia
- Beberapa commands hanya tersedia saat game aktif

### Q: Siapa yang bisa menggunakan command admin?
**A:** 
- Host game (yang membuat game)
- Users dengan permission "Manage Messages"
- Owner bot (jika diset di `.env`)

## 🐺 Game Rules

### Q: Bagaimana cara menang sebagai Werewolf?
**A:** Werewolf menang jika jumlah werewolf ≥ jumlah warga yang hidup.

### Q: Bagaimana cara menang sebagai Village?
**A:** Village menang jika semua werewolf tereliminasi.

### Q: Apa itu Tanner dan bagaimana cara menangnya?
**A:** Tanner adalah peran netral yang menang jika berhasil tereliminasi oleh vote (bukan dibunuh werewolf).

### Q: Kemampuan Guardian apa saja?
**A:** Guardian bisa melindungi satu pemain setiap malam, tapi tidak bisa melindungi diri sendiri atau orang yang sama berturut-turut.

### Q: Witch punya kemampuan apa?
**A:** Witch punya 2 ramuan (masing-masing 1x per game):
- Ramuan penyembuh: menyelamatkan korban werewolf
- Ramuan racun: membunuh satu pemain

## 🔧 Troubleshooting

### Q: Game stuck di fase tertentu
**A:** 
- Host bisa gunakan `ww akhiri` untuk reset game
- Admin server bisa restart bot
- Cek logs untuk error

### Q: Bot crash terus-menerus
**A:** 
- Cek logs untuk error message
- Pastikan semua dependencies terinstall
- Gunakan PM2 untuk auto-restart
- Update Node.js ke versi terbaru

### Q: Performance lambat
**A:** 
- Monitor dengan `ww stats`
- Restart bot secara berkala
- Cek memory dan CPU usage server
- Kurangi jumlah concurrent games jika perlu

## 📞 Support

### Q: Dimana saya bisa minta bantuan?
**A:** 
- Baca dokumentasi: README.md, SETUP.md, QUICKSTART.md
- Cek FAQ ini
- Buat issue di GitHub repository
- Join Discord server untuk bantuan real-time

### Q: Bagaimana cara melaporkan bug?
**A:** 
1. Cek apakah bug sudah dilaporkan di GitHub Issues
2. Kumpulkan informasi: steps to reproduce, error logs, screenshots
3. Buat issue baru dengan template yang disediakan
4. Sertakan informasi environment (OS, Node.js version, dll)

### Q: Bisa request fitur baru?
**A:** Ya! Buat feature request di GitHub Issues dengan:
- Deskripsi fitur yang diinginkan
- Use case dan alasan mengapa fitur ini berguna
- Mockup atau contoh jika memungkinkan

---

**Tidak menemukan jawaban yang Anda cari?**

- 📖 Baca [SETUP.md](SETUP.md) untuk panduan teknis
- ⚡ Gunakan [QUICKSTART.md](QUICKSTART.md) untuk setup cepat
- 🐛 Buat issue di GitHub untuk pertanyaan spesifik
- 💬 Join Discord server untuk bantuan real-time