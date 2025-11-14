module.exports = {
    name: 'mulai',
    aliases: ['start', 'begin'],
    description: 'Memulai game Werewolf yang sedang menunggu pemain',
    usage: 'ww mulai',
    cooldown: 5,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung. Gunakan `ww buat` untuk membuat game baru.');
        }
        
        if (game.status !== 'waiting') {
            return message.reply('❌ Game sudah dimulai atau sudah berakhir.');
        }
        
        if (game.players.size < 5) {
            return message.reply(`❌ Butuh minimal 5 pemain untuk memulai. Saat ini ada ${game.players.size} pemain.`);
        }
        
        // Check if user is the host or has manage messages permission
        const isHost = game.host === message.author.id;
        const hasPermission = message.member.permissions.has('MANAGE_MESSAGES');
        
        if (!isHost && !hasPermission) {
            return message.reply('❌ Hanya host game atau moderator yang dapat memulai game.');
        }
        
        try {
            await game.startGame();
            
            const embed = {
                color: 0xff6b35,
                title: '🎮 Game Werewolf Dimulai!',
                description: 'Game telah dimulai! Peran telah dibagikan melalui DM.',
                fields: [
                    {
                        name: 'Jumlah Pemain',
                        value: game.players.size.toString(),
                        inline: true
                    },
                    {
                        name: 'Fase Saat Ini',
                        value: 'Malam Pertama',
                        inline: true
                    },
                    {
                        name: 'Instruksi',
                        value: 'Periksa DM Anda untuk mengetahui peran dan instruksi selanjutnya.',
                        inline: false
                    }
                ],
                footer: {
                    text: 'Selamat bermain! 🐺'
                }
            };
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            message.reply(`❌ Gagal memulai game: ${error.message}`);
        }
    }
};