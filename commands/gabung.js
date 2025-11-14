module.exports = {
    name: 'gabung',
    aliases: ['join', 'masuk'],
    description: 'Bergabung ke dalam game Werewolf yang sedang menunggu pemain',
    usage: 'ww gabung',
    cooldown: 3,
    async execute(message, args, gameManager) { // ← Parameter
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung. Gunakan `ww buat` untuk membuat game baru.');
        }
        
        if (game.status !== 'waiting') {
            return message.reply('❌ Game sudah dimulai atau sudah berakhir. Tunggu game berikutnya.');
        }
        
        if (game.hasPlayer(message.author.id)) {
            return message.reply('❌ Anda sudah bergabung dalam game ini.');
        }
        
        if (game.players.size >= 20) {
            return message.reply('❌ Game sudah penuh (maksimal 20 pemain).');
        }
        
        try {
            game.addPlayer(message.author.id, message.author.username);
            
            const embed = {
                color: 0x00ff00,
                title: '✅ Berhasil Bergabung!',
                description: `${message.author.username} telah bergabung ke dalam game.`,
                fields: [
                    {
                        name: 'Pemain Saat Ini',
                        value: `${game.players.size}/20`,
                        inline: true
                    },
                    {
                        name: 'Status',
                        value: game.players.size >= 5 ? 'Siap dimulai' : `Butuh ${5 - game.players.size} pemain lagi`,
                        inline: true
                    }
                ],
                footer: {
                    text: game.players.size >= 5 ? 'Ketik "ww mulai" untuk memulai game' : 'Minimal 5 pemain untuk memulai'
                }
            };
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            message.reply(`❌ Gagal bergabung: ${error.message}`);
        }
    }
};