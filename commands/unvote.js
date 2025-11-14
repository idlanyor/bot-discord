module.exports = {
    name: 'unvote',
    aliases: ['batal', 'cancel', 'batalvote'],
    description: 'Membatalkan suara voting yang sudah diberikan',
    usage: 'ww unvote',
    cooldown: 1,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        if (game.status !== 'playing') {
            return message.reply('❌ Game belum dimulai atau sudah berakhir.');
        }
        
        if (game.phase !== 'voting') {
            return message.reply('❌ Voting hanya dapat dilakukan saat fase voting.');
        }
        
        const player = game.getPlayer(message.author.id);
        if (!player) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        if (!player.isAlive) {
            return message.reply('❌ Pemain yang sudah mati tidak dapat voting.');
        }
        
        // Check if player has voted
        if (!game.votes.has(message.author.id)) {
            return message.reply('❌ Anda belum memberikan suara untuk dibatalkan.');
        }
        
        try {
            // Get current vote target
            const currentVote = game.votes.get(message.author.id);
            const targetPlayer = game.getPlayer(currentVote);
            const targetName = targetPlayer ? targetPlayer.name : 'Unknown';
            
            // Remove vote
            game.votes.delete(message.author.id);
            
            const embed = {
                color: 0x95a5a6,
                title: '🗳️ Suara Dibatalkan',
                description: `**${player.name}** telah membatalkan suaranya.`,
                fields: [
                    {
                        name: '❌ Suara Sebelumnya',
                        value: targetName,
                        inline: true
                    },
                    {
                        name: '📊 Status Voting',
                        value: `${game.votes.size}/${Array.from(game.players.values()).filter(p => p.isAlive).length} pemain telah voting`,
                        inline: true
                    }
                ],
                footer: {
                    text: 'Anda dapat memberikan suara baru dengan ww vote @pemain'
                }
            };
            
            await message.reply({ embeds: [embed] });
            
            // Show current vote counts
            const voteCounts = new Map();
            for (const [voterId, targetId] of game.votes) {
                const count = voteCounts.get(targetId) || 0;
                voteCounts.set(targetId, count + 1);
            }
            
            if (voteCounts.size > 0) {
                const voteList = Array.from(voteCounts.entries())
                    .map(([targetId, count]) => {
                        const target = game.getPlayer(targetId);
                        const targetName = target ? target.name : 'Unknown';
                        return `**${targetName}**: ${count} suara`;
                    })
                    .join('\n');
                
                const voteEmbed = {
                    color: 0xf39c12,
                    title: '📊 Perhitungan Suara Saat Ini',
                    description: voteList || 'Belum ada suara',
                    footer: {
                        text: `${game.votes.size}/${Array.from(game.players.values()).filter(p => p.isAlive).length} pemain telah voting`
                    }
                };
                
                setTimeout(async () => {
                    await message.channel.send({ embeds: [voteEmbed] });
                }, 1000);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal membatalkan suara: ${error.message}`);
        }
    }
};