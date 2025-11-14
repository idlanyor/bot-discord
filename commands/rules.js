module.exports = {
    name: 'rules',
    aliases: ['aturan', 'rule', 'peraturan'],
    description: 'Menampilkan aturan permainan Werewolf',
    usage: 'ww rules',
    cooldown: 5,
    async execute(message, args, gameManager) {
        const embed = {
            color: 0x8b4513,
            title: '🐺 Aturan Permainan Werewolf',
            description: 'Berikut adalah aturan lengkap permainan Werewolf:',
            fields: [
                {
                    name: '🎯 Tujuan Permainan',
                    value: [
                        '**Warga:** Eliminasi semua Werewolf',
                        '**Werewolf:** Bunuh semua Warga atau samakan jumlah',
                        '**Tanner:** Tereliminasi melalui voting untuk menang'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '⏰ Fase Permainan',
                    value: [
                        '**🌅 Pagi:** Pengumuman hasil malam',
                        '**☀️ Siang:** Diskusi bebas antar pemain',
                        '**🌆 Sore:** Voting eliminasi pemain',
                        '**🌙 Malam:** Werewolf dan peran khusus beraksi'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🗳️ Aturan Voting',
                    value: [
                        '• Setiap pemain hidup wajib vote',
                        '• Vote dengan `ww vote @pemain`',
                        '• Bisa ganti vote sebelum waktu habis',
                        '• Pemain dengan suara terbanyak tereliminasi',
                        '• Jika seri, tidak ada yang tereliminasi'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🌙 Aturan Malam',
                    value: [
                        '• Werewolf pilih target bunuh',
                        '• Peran khusus gunakan kemampuan',
                        '• Semua aksi dilakukan secara bersamaan',
                        '• Hasil diumumkan pagi hari'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '⚖️ Aturan Umum',
                    value: [
                        '• Minimal 5 pemain untuk mulai',
                        '• Maksimal 15 pemain per game',
                        '• Dilarang berbagi informasi di luar game',
                        '• Pemain mati tidak boleh bicara di channel',
                        '• Host dapat mengakhiri game paksa'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🎭 Kemampuan Khusus',
                    value: [
                        '• **Hunter:** Tembak 1 pemain saat mati',
                        '• **Witch:** 1x heal, 1x poison per game',
                        '• **Guardian:** Lindungi, tidak boleh sama 2x berturut',
                        '• **Necromancer:** Hidupkan 1 pemain, 1x per game'
                    ].join('\n'),
                    inline: false
                }
            ],
            footer: {
                text: 'Gunakan ww roles untuk melihat daftar peran | ww help untuk perintah'
            }
        };
        
        await message.reply({ embeds: [embed] });
    }
};