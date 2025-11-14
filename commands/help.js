module.exports = {
    name: 'help',
    aliases: ['bantuan', 'commands', 'perintah'],
    description: 'Menampilkan daftar semua perintah yang tersedia',
    usage: 'ww help atau ww help [nama perintah]',
    cooldown: 3,
    async execute(message, args, gameManager) {
        const { CommandHandler } = require('../utils/CommandHandler');
        
        if (args.length > 0) {
            // Show specific command help
            const commandName = args[0].toLowerCase();
            const command = CommandHandler.getCommand(commandName);
            
            if (!command) {
                return message.reply(`❌ Perintah \`${commandName}\` tidak ditemukan.`);
            }
            
            const embed = {
                color: 0x3498db,
                title: `📖 Help: ${command.name}`,
                fields: [
                    {
                        name: '📝 Deskripsi',
                        value: command.description || 'Tidak ada deskripsi',
                        inline: false
                    },
                    {
                        name: '💡 Penggunaan',
                        value: `\`${command.usage || `ww ${command.name}`}\``,
                        inline: false
                    }
                ]
            };
            
            if (command.aliases && command.aliases.length > 0) {
                embed.fields.push({
                    name: '🔄 Alias',
                    value: command.aliases.map(alias => `\`${alias}\``).join(', '),
                    inline: false
                });
            }
            
            if (command.cooldown) {
                embed.fields.push({
                    name: '⏱️ Cooldown',
                    value: `${command.cooldown} detik`,
                    inline: true
                });
            }
            
            return message.reply({ embeds: [embed] });
        }
        
        // Show all commands
        const embed = {
            color: 0x3498db,
            title: '🐺 Werewolf Bot - Daftar Perintah',
            description: 'Berikut adalah daftar semua perintah yang tersedia. Gunakan `ww help [nama perintah]` untuk detail lebih lanjut.',
            fields: [
                {
                    name: '🎮 Perintah Game Dasar',
                    value: [
                        '`ww buat` - Membuat game baru',
                        '`ww gabung` - Bergabung ke game',
                        '`ww keluar` - Keluar dari game',
                        '`ww mulai` - Memulai game',
                        '`ww status` - Melihat status game',
                        '`ww akhiri` - Mengakhiri game'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🗳️ Perintah Voting & Diskusi',
                    value: [
                        '`ww vote` - Memberikan suara eliminasi',
                        '`ww unvote` - Membatalkan suara'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🌙 Perintah Kemampuan Malam',
                    value: [
                        '`ww bunuh` - Werewolf membunuh target',
                        '`ww lihat` - Seer melihat peran pemain',
                        '`ww lindungi` - Guardian melindungi pemain',
                        '`ww obat` - Witch menggunakan ramuan'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '⚡ Perintah Kemampuan Khusus',
                    value: [
                        '`ww tembak` - Hunter menembak setelah mati',
                        '`ww hidupkan` - Necromancer menghidupkan pemain'
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '❓ Perintah Bantuan',
                    value: [
                        '`ww help` - Menampilkan daftar perintah',
                        '`ww rules` - Menampilkan aturan permainan',
                        '`ww roles` - Menampilkan daftar peran'
                    ].join('\n'),
                    inline: false
                }
            ],
            footer: {
                text: 'Prefix: ww | Contoh: ww buat, ww gabung, ww vote @pemain'
            }
        };
        
        // Add game-specific info if there's an active game
        const game = gameManager.getGame(message.guild.id);
        if (game) {
            let gameStatus = '';
            switch (game.status) {
                case 'waiting':
                    gameStatus = `🟡 Menunggu pemain (${game.players.size}/${game.maxPlayers})`;
                    break;
                case 'playing':
                    const alivePlayers = Array.from(game.players.values()).filter(p => p.isAlive).length;
                    gameStatus = `🟢 Sedang bermain - Hari ${game.day} (${game.phase}) - ${alivePlayers} pemain hidup`;
                    break;
                case 'ended':
                    gameStatus = '🔴 Game berakhir';
                    break;
            }
            
            embed.fields.unshift({
                name: '🎯 Status Game Saat Ini',
                value: gameStatus,
                inline: false
            });
        }
        
        await message.reply({ embeds: [embed] });
    }
};