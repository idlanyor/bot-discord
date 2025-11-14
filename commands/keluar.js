module.exports = {
    name: 'keluar',
    aliases: ['leave', 'quit', 'exit'],
    description: 'Keluar dari game Werewolf yang sedang berlangsung',
    usage: 'ww keluar',
    cooldown: 3,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        const player = game.getPlayer(message.author.id);
        if (!player) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        if (game.status === 'playing') {
            return message.reply('❌ Tidak dapat keluar saat game sedang berlangsung. Game akan berakhir jika Anda disconnect.');
        }
        
        if (game.status !== 'waiting') {
            return message.reply('❌ Game sudah berakhir.');
        }
        
        try {
            game.removePlayer(message.author.id);
            
            const embed = {
                color: 0xff6b35,
                title: '👋 Pemain Keluar',
                description: `${message.author.username} telah keluar dari game.`,
                fields: [
                    {
                        name: 'Pemain Tersisa',
                        value: `${game.players.size}/20`,
                        inline: true
                    },
                    {
                        name: 'Status',
                        value: game.players.size >= 5 ? 'Masih bisa dimulai' : `Butuh ${5 - game.players.size} pemain lagi`,
                        inline: true
                    }
                ],
                footer: {
                    text: game.players.size === 0 ? 'Game akan dihapus karena tidak ada pemain' : 'Ketik "ww gabung" untuk bergabung kembali'
                }
            };
            
            message.reply({ embeds: [embed] });
            
            // If no players left, end the game
            if (game.players.size === 0) {
                setTimeout(() => {
                    gameManager.endGame(message.guild.id);
                }, 5000); // Give 5 seconds before removing empty game
            }
            
            // If the host left, assign new host
            if (game.host === message.author.id && game.players.size > 0) {
                const newHost = Array.from(game.players.values())[0];
                game.host = newHost.id;
                
                message.channel.send(`👑 ${newHost.name} sekarang menjadi host game.`);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal keluar dari game: ${error.message}`);
        }
    }
};