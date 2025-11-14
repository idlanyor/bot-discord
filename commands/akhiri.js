module.exports = {
    name: 'akhiri',
    aliases: ['end', 'stop', 'finish'],
    description: 'Mengakhiri game Werewolf secara paksa (hanya host atau moderator)',
    usage: 'ww akhiri',
    cooldown: 5,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        // Check permissions
        const isHost = game.host === message.author.id;
        const hasPermission = message.member.permissions.has('MANAGE_MESSAGES');
        
        if (!isHost && !hasPermission) {
            return message.reply('❌ Hanya host game atau moderator yang dapat mengakhiri game.');
        }
        
        // Confirmation for active games
        if (game.status === 'playing') {
            const embed = {
                color: 0xe74c3c,
                title: '⚠️ Konfirmasi Akhiri Game',
                description: 'Game sedang berlangsung. Apakah Anda yakin ingin mengakhiri game?',
                fields: [
                    {
                        name: 'Pemain Aktif',
                        value: Array.from(game.players.values()).filter(p => p.isAlive).length.toString(),
                        inline: true
                    },
                    {
                        name: 'Fase Saat Ini',
                        value: this.getPhaseText(game.phase),
                        inline: true
                    },
                    {
                        name: 'Hari Ke-',
                        value: game.day.toString(),
                        inline: true
                    }
                ],
                footer: {
                    text: 'Ketik "ww akhiri paksa" untuk mengonfirmasi'
                }
            };
            
            if (!args.includes('paksa')) {
                return message.reply({ embeds: [embed] });
            }
        }
        
        try {
            // Get final game stats
            const totalPlayers = game.players.size;
            const alivePlayers = Array.from(game.players.values()).filter(p => p.isAlive).length;
            const gameStatus = game.status;
            const currentPhase = game.phase;
            const dayCount = game.day;
            
            // End the game
            gameManager.endGame(message.guild.id);
            
            const embed = {
                color: 0x95a5a6,
                title: '🏁 Game Berakhir',
                description: `Game Werewolf telah diakhiri oleh ${message.author.username}.`,
                fields: [
                    {
                        name: '📊 Statistik Game',
                        value: `Total Pemain: ${totalPlayers}\nPemain Hidup: ${alivePlayers}\nHari Ke-: ${dayCount}`,
                        inline: true
                    },
                    {
                        name: '🎮 Status Terakhir',
                        value: `Status: ${this.getStatusText(gameStatus)}\nFase: ${this.getPhaseText(currentPhase)}`,
                        inline: true
                    }
                ],
                footer: {
                    text: 'Terima kasih telah bermain! Ketik "ww buat" untuk game baru.'
                },
                timestamp: new Date()
            };
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            message.reply(`❌ Gagal mengakhiri game: ${error.message}`);
        }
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