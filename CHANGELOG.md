# Changelog

Semua perubahan penting pada proyek ini akan didokumentasikan dalam file ini.

Format berdasarkan [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
dan proyek ini mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Dokumentasi lengkap (README.md, CONTRIBUTING.md)
- File konfigurasi (.env.example, .gitignore)
- License file (MIT)

## [1.0.0] - 2024-01-20

### Added
- **Core Features**
  - Bot Discord dengan support multi-server
  - Sistem manajemen game (GameManager)
  - Command handler dengan alias dan cooldown
  - Error handling dan logging komprehensif

- **Game Features**
  - 10 peran unik: Warga, Werewolf, Alpha, Guardian, Seer, Sorcerer, Tanner, Witch, Hunter, Necromancer
  - Sistem fase permainan: Pagi, Diskusi, Voting, Malam
  - Voting system dengan penanganan seri
  - Kemampuan khusus untuk setiap peran
  - Win condition detection

- **Visual Features**
  - Gambar interaktif menggunakan Canvas API
  - Status game visual
  - Hasil voting dengan grafik
  - Fase malam dengan animasi
  - Hasil pagi dengan statistik

- **Commands (Bahasa Indonesia)**
  - `ww buat` - Membuat game baru
  - `ww gabung` - Bergabung ke game
  - `ww keluar` - Keluar dari game
  - `ww mulai` - Memulai game
  - `ww akhiri` - Mengakhiri game
  - `ww status` - Melihat status game
  - `ww vote` - Memberikan suara
  - `ww bunuh` - Werewolf membunuh (malam)
  - `ww lihat` - Seer melihat peran (malam)
  - `ww lindungi` - Guardian melindungi (malam)
  - `ww obat` - Witch menyembuhkan (malam)
  - `ww racun` - Witch meracuni (malam)
  - `ww tembak` - Hunter menembak setelah mati
  - `ww hidupkan` - Necromancer menghidupkan
  - `ww bantuan` - Menampilkan bantuan
  - `ww aturan` - Menampilkan aturan
  - `ww peran` - Menampilkan daftar peran
  - `ww stats` - Statistik sistem (admin)

- **Technical Features**
  - Winston logging dengan rotasi file
  - Error tracking dan statistics
  - Memory usage monitoring
  - Automatic log cleanup
  - Permission system
  - Rate limiting

### Technical Details
- **Dependencies**
  - discord.js ^14.14.1
  - canvas ^2.11.2
  - dotenv ^16.3.1
  - fs-extra ^11.2.0
  - winston ^3.11.0

- **Development Dependencies**
  - nodemon ^3.0.2
  - jest ^29.7.0

- **Node.js Requirements**
  - Node.js >= 16.0.0

### File Structure
```
werewolf-discord-bot/
├── commands/
│   ├── bantuan.js
│   ├── buat.js
│   ├── gabung.js
│   ├── keluar.js
│   ├── mulai.js
│   ├── akhiri.js
│   ├── status.js
│   ├── vote.js
│   ├── bunuh.js
│   ├── lihat.js
│   ├── lindungi.js
│   ├── obat.js
│   ├── racun.js
│   ├── tembak.js
│   ├── hidupkan.js
│   ├── aturan.js
│   ├── peran.js
│   └── stats.js
├── events/
│   ├── ready.js
│   └── messageCreate.js
├── game/
│   ├── roles/
│   │   ├── Villager.js
│   │   ├── Werewolf.js
│   │   ├── AlphaWerewolf.js
│   │   ├── Guardian.js
│   │   ├── Seer.js
│   │   ├── Sorcerer.js
│   │   ├── Tanner.js
│   │   ├── Witch.js
│   │   ├── Hunter.js
│   │   └── Necromancer.js
│   ├── Player.js
│   ├── RoleManager.js
│   └── WerewolfGame.js
├── utils/
│   ├── CommandHandler.js
│   ├── GameManager.js
│   ├── ErrorHandler.js
│   └── ImageGenerator.js
├── logs/
├── index.js
├── package.json
├── .env.example
├── .gitignore
├── LICENSE
├── README.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

## [0.1.0] - 2024-01-15

### Added
- Initial project setup
- Basic Discord bot structure
- Core game logic foundation

---

## Format Changelog

### Types of Changes
- **Added** untuk fitur baru
- **Changed** untuk perubahan pada fitur yang sudah ada
- **Deprecated** untuk fitur yang akan dihapus
- **Removed** untuk fitur yang sudah dihapus
- **Fixed** untuk bug fixes
- **Security** untuk vulnerability fixes

### Version Numbering
- **MAJOR** version untuk incompatible API changes
- **MINOR** version untuk functionality yang ditambahkan secara backward-compatible
- **PATCH** version untuk backward-compatible bug fixes