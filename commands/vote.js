module.exports = {
    name: 'vote',
    aliases: ['pilih', 'voting'],
    description: 'Memberikan suara untuk mengeliminasi pemain',
    usage: 'ww vote @pemain atau ww vote [nama pemain]',
    cooldown: 2,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        if (game.status !== 'playing') {
            return message.reply('❌ Game belum dimulai atau sudah berakhir.');
        }
        
        if (game.phase !== 'voting') {
            return message.reply('❌ Saat ini bukan fase voting. Tunggu hingga fase voting dimulai.');
        }
        
        const voter = game.getPlayer(message.author.id);
        if (!voter) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        if (!voter.isAlive) {
            return message.reply('❌ Pemain yang sudah mati tidak dapat memberikan suara.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan siapa yang ingin Anda vote. Contoh: `ww vote @pemain`');
        }
        
        // Parse target
        let targetId = null;
        let targetName = null;
        
        // Check if it's a mention
        const mention = message.mentions.users.first();
        if (mention) {
            targetId = mention.id;
            targetName = mention.username;
        } else {
            // Try to find by name
            const searchName = args.join(' ').toLowerCase();
            const targetPlayer = Array.from(game.players.values()).find(player => 
                player.name.toLowerCase().includes(searchName) && player.isAlive
            );
            
            if (targetPlayer) {
                targetId = targetPlayer.id;
                targetName = targetPlayer.name;
            }
        }
        
        if (!targetId) {
            return message.reply('❌ Pemain tidak ditemukan atau sudah mati. Pastikan nama pemain benar.');
        }
        
        const target = game.getPlayer(targetId);
        if (!target) {
            return message.reply('❌ Pemain tersebut tidak terdaftar dalam game.');
        }
        
        if (!target.isAlive) {
            return message.reply('❌ Tidak dapat vote pemain yang sudah mati.');
        }
        
        if (targetId === message.author.id) {
            return message.reply('❌ Anda tidak dapat vote diri sendiri.');
        }
        
        try {
            // Record the vote
            game.votes.set(message.author.id, targetId);
            
            const embed = {
                color: 0xff9500,
                title: '🗳️ Vote Tercatat',
                description: `${message.author.username} telah memberikan suara untuk **${targetName}**`,
                fields: [
                    {
                        name: 'Total Suara Masuk',
                        value: `${game.votes.size}/${Array.from(game.players.values()).filter(p => p.isAlive).length}`,
                        inline: true
                    },
                    {
                        name: 'Waktu Tersisa',
                        value: 'Menunggu semua pemain vote atau waktu habis',
                        inline: true
                    }
                ],
                footer: {
                    text: 'Anda dapat mengubah vote dengan memberikan suara lagi'
                }
            };
            
            message.reply({ embeds: [embed] });
            
            // Check if all alive players have voted
            const alivePlayers = Array.from(game.players.values()).filter(p => p.isAlive);
            if (game.votes.size >= alivePlayers.length) {
                // All players have voted, process immediately
                setTimeout(() => {
                    game.processVoting();
                }, 2000); // Small delay to let people see the final vote
            }
            
        } catch (error) {
            message.reply(`❌ Gagal mencatat vote: ${error.message}`);
        }
    }
};