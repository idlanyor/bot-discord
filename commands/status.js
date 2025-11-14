module.exports = {
    name: 'status',
    aliases: ['info', 'game'],
    description: 'Melihat status game Werewolf saat ini',
    usage: 'ww status',
    cooldown: 3,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung di server ini.');
        }
        
        // Send game status image
        await game.sendGameStatusImage();
        
        const embed = {
            color: 0x3498db,
            title: '📊 Status Game Werewolf',
            fields: [],
            timestamp: new Date(),
            footer: {
                text: 'Werewolf Bot'
            }
        };
        
        // Basic game info
        embed.fields.push({
            name: '🎮 Status Game',
            value: this.getStatusText(game.status),
            inline: true
        });
        
        if (game.status === 'playing') {
            embed.fields.push({
                name: '🌙 Fase Saat Ini',
                value: this.getPhaseText(game.phase),
                inline: true
            });
            
            embed.fields.push({
                name: '📅 Hari Ke-',
                value: game.day.toString(),
                inline: true
            });
        }
        
        // Player count
        const alivePlayers = Array.from(game.players.values()).filter(p => p.isAlive);
        const deadPlayers = Array.from(game.players.values()).filter(p => !p.isAlive);
        
        embed.fields.push({
            name: '👥 Pemain',
            value: `Total: ${game.players.size}\nHidup: ${alivePlayers.length}\nMati: ${deadPlayers.length}`,
            inline: true
        });
        
        // Host info
        if (game.host) {
            try {
                const hostUser = await message.client.users.fetch(game.host);
                embed.fields.push({
                    name: '👑 Host',
                    value: hostUser.username,
                    inline: true
                });
            } catch (error) {
                embed.fields.push({
                    name: '👑 Host',
                    value: 'Unknown',
                    inline: true
                });
            }
        }
        
        // Game phase specific info
        if (game.status === 'playing') {
            if (game.phase === 'voting' && game.votes.size > 0) {
                embed.fields.push({
                    name: '🗳️ Voting Progress',
                    value: `${game.votes.size}/${alivePlayers.length} pemain telah vote`,
                    inline: true
                });
            }
            
            // Show alive players list
            if (alivePlayers.length > 0) {
                const aliveList = alivePlayers.map(p => p.name).join(', ');
                embed.fields.push({
                    name: '💚 Pemain Hidup',
                    value: aliveList.length > 1024 ? `${aliveList.substring(0, 1020)}...` : aliveList,
                    inline: false
                });
            }
            
            // Show dead players if any
            if (deadPlayers.length > 0) {
                const deadList = deadPlayers.map(p => `${p.name} (${p.deathCause || 'Unknown'})`).join(', ');
                embed.fields.push({
                    name: '💀 Pemain Mati',
                    value: deadList.length > 1024 ? `${deadList.substring(0, 1020)}...` : deadList,
                    inline: false
                });
            }
        } else if (game.status === 'waiting') {
            // Show waiting players
            const playerList = Array.from(game.players.values()).map(p => p.name).join(', ');
            embed.fields.push({
                name: '⏳ Pemain Menunggu',
                value: playerList || 'Belum ada pemain',
                inline: false
            });
            
            embed.fields.push({
                name: '📝 Info',
                value: game.players.size >= 5 ? 
                    'Game siap dimulai! Ketik `ww mulai` untuk memulai.' : 
                    `Butuh ${5 - game.players.size} pemain lagi untuk memulai.`,
                inline: false
            });
        } else if (game.status === 'ended') {
            if (game.winner) {
                embed.fields.push({
                    name: '🏆 Pemenang',
                    value: game.winner,
                    inline: false
                });
            }
        }
        
        message.reply({ embeds: [embed] });
    },
    
    getStatusText(status) {
        switch (status) {
            case 'waiting': return '⏳ Menunggu Pemain';
            case 'starting': return '🚀 Memulai Game';
            case 'playing': return '🎮 Sedang Bermain';
            case 'ended': return '🏁 Game Berakhir';
            default: return '❓ Status Tidak Diketahui';
        }
    },
    
    getPhaseText(phase) {
        switch (phase) {
            case 'lobby': return '🏠 Lobby';
            case 'morning': return '🌅 Pagi';
            case 'discussion': return '💬 Diskusi';
            case 'voting': return '🗳️ Voting';
            case 'night': return '🌙 Malam';
            default: return '❓ Fase Tidak Diketahui';
        }
    }
};