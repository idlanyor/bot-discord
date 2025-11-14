module.exports = {
    name: 'roles',
    aliases: ['peran', 'role', 'karakter'],
    description: 'Menampilkan daftar semua peran yang tersedia',
    usage: 'ww roles atau ww roles [nama peran]',
    cooldown: 3,
    async execute(message, args, gameManager) {
        if (args.length > 0) {
            // Show specific role info
            const roleName = args[0].toLowerCase();
            const roleDetails = getRoleDetails(roleName);
            
            if (!roleDetails) {
                return message.reply(`❌ Peran \`${roleName}\` tidak ditemukan.`);
            }
            
            const embed = {
                color: roleDetails.color,
                title: `${roleDetails.emoji} ${roleDetails.name}`,
                description: roleDetails.description,
                fields: [
                    {
                        name: '🏷️ Tim',
                        value: roleDetails.team,
                        inline: true
                    },
                    {
                        name: '🎯 Tujuan',
                        value: roleDetails.goal,
                        inline: true
                    },
                    {
                        name: '⚡ Kemampuan',
                        value: roleDetails.ability,
                        inline: false
                    }
                ]
            };
            
            if (roleDetails.notes) {
                embed.fields.push({
                    name: '📝 Catatan',
                    value: roleDetails.notes,
                    inline: false
                });
            }
            
            return message.reply({ embeds: [embed] });
        }
        
        // Show all roles
        const embed = {
            color: 0x3498db,
            title: '🎭 Daftar Peran Werewolf',
            description: 'Berikut adalah semua peran yang tersedia dalam permainan. Gunakan `ww roles [nama peran]` untuk detail.',
            fields: [
                {
                    name: '👥 Tim Warga',
                    value: [
                        '👨‍🌾 **Warga** - Peran dasar, vote untuk eliminasi Werewolf',
                        '🔮 **Seer** - Dapat melihat peran pemain lain di malam hari',
                        '🛡️ **Guardian** - Melindungi pemain dari serangan Werewolf',
                        '🧙‍♀️ **Witch** - Memiliki ramuan penyembuh dan racun',
                        '🏹 **Hunter** - Dapat menembak 1 pemain saat mati',
                        '💀 **Necromancer** - Dapat menghidupkan 1 pemain yang mati'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🐺 Tim Werewolf',
                    value: [
                        '🐺 **Werewolf** - Membunuh warga di malam hari',
                        '🐺👑 **Alpha Werewolf** - Werewolf dengan kemampuan khusus',
                        '🔮🌙 **Sorcerer** - Werewolf yang dapat melihat peran seperti Seer'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🎭 Tim Netral',
                    value: [
                        '🎭 **Tanner** - Menang jika tereliminasi melalui voting'
                    ].join('\n'),
                    inline: false
                }
            ],
            footer: {
                text: 'Peran akan dibagikan secara acak saat game dimulai'
            }
        };
        
        await message.reply({ embeds: [embed] });
    }
};

function getRoleDetails(roleName) {
    const roles = {
        'warga': {
            name: 'Warga',
            emoji: '👨‍🌾',
            color: 0x2ecc71,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Peran dasar dalam permainan Werewolf. Warga harus bekerja sama untuk menemukan dan mengeliminasi semua Werewolf.',
            ability: 'Tidak memiliki kemampuan khusus. Hanya dapat berpartisipasi dalam voting siang hari.',
            notes: 'Warga mengandalkan diskusi dan deduksi untuk mengidentifikasi Werewolf.'
        },
        'werewolf': {
            name: 'Werewolf',
            emoji: '🐺',
            color: 0xe74c3c,
            team: 'Werewolf',
            goal: 'Bunuh semua Warga atau samakan jumlah',
            description: 'Makhluk jahat yang berburu di malam hari. Werewolf bekerja sama untuk mengeliminasi warga.',
            ability: 'Dapat memilih target untuk dibunuh setiap malam. Semua Werewolf memilih bersama.',
            notes: 'Werewolf dapat berkomunikasi secara rahasia dan mengetahui identitas sesama Werewolf.'
        },
        'alpha': {
            name: 'Alpha Werewolf',
            emoji: '🐺👑',
            color: 0x8e44ad,
            team: 'Werewolf',
            goal: 'Bunuh semua Warga atau samakan jumlah',
            description: 'Pemimpin kawanan Werewolf dengan kemampuan khusus.',
            ability: 'Selain kemampuan Werewolf biasa, Alpha memiliki kemampuan tambahan yang akan diumumkan saat game.',
            notes: 'Alpha Werewolf adalah versi yang lebih kuat dari Werewolf biasa.'
        },
        'seer': {
            name: 'Seer',
            emoji: '🔮',
            color: 0x3498db,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Peramal yang dapat melihat identitas sebenarnya dari pemain lain.',
            ability: 'Setiap malam dapat melihat peran dari satu pemain. Gunakan `ww lihat @pemain`.',
            notes: 'Informasi Seer sangat berharga, tetapi harus berhati-hati agar tidak terdeteksi Werewolf.'
        },
        'guardian': {
            name: 'Guardian',
            emoji: '🛡️',
            color: 0xf39c12,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Pelindung yang dapat menghalangi serangan Werewolf.',
            ability: 'Setiap malam dapat melindungi satu pemain dari serangan. Gunakan `ww lindungi @pemain`.',
            notes: 'Tidak dapat melindungi pemain yang sama dua malam berturut-turut. Tidak dapat melindungi diri sendiri.'
        },
        'witch': {
            name: 'Witch',
            emoji: '🧙‍♀️',
            color: 0x9b59b6,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Penyihir dengan ramuan penyembuh dan racun.',
            ability: 'Memiliki 1 ramuan penyembuh dan 1 ramuan racun yang dapat digunakan sekali per game. Gunakan `ww obat heal/poison @pemain`.',
            notes: 'Witch mengetahui siapa yang diserang Werewolf dan dapat menyelamatkan atau membunuh pemain.'
        },
        'hunter': {
            name: 'Hunter',
            emoji: '🏹',
            color: 0x8b4513,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Pemburu yang dapat membalas dendam saat mati.',
            ability: 'Saat mati (dibunuh atau divote), dapat menembak satu pemain. Gunakan `ww tembak @pemain`.',
            notes: 'Kemampuan Hunter dapat menciptakan reaksi berantai jika menembak Hunter lain.'
        },
        'sorcerer': {
            name: 'Sorcerer',
            emoji: '🔮🌙',
            color: 0x2c3e50,
            team: 'Werewolf',
            goal: 'Bunuh semua Warga atau samakan jumlah',
            description: 'Werewolf dengan kemampuan melihat seperti Seer.',
            ability: 'Dapat melihat peran pemain lain seperti Seer, tetapi berada di tim Werewolf.',
            notes: 'Sorcerer dapat menyamar sebagai Seer untuk menyesatkan warga.'
        },
        'tanner': {
            name: 'Tanner',
            emoji: '🎭',
            color: 0x95a5a6,
            team: 'Netral',
            goal: 'Tereliminasi melalui voting',
            description: 'Peran netral yang ingin mati untuk menang.',
            ability: 'Tidak memiliki kemampuan khusus, tetapi menang jika tereliminasi melalui voting.',
            notes: 'Tanner akan berusaha terlihat mencurigakan agar divote oleh pemain lain.'
        },
        'necromancer': {
            name: 'Necromancer',
            emoji: '💀',
            color: 0x800080,
            team: 'Warga',
            goal: 'Eliminasi semua Werewolf',
            description: 'Ahli sihir gelap yang dapat menghidupkan orang mati.',
            ability: 'Dapat menghidupkan satu pemain yang mati, hanya sekali per game. Gunakan `ww hidupkan @pemain`.',
            notes: 'Kemampuan Necromancer sangat kuat tetapi hanya dapat digunakan sekali.'
        }
    };
    
    return roles[roleName] || null;
}