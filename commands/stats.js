const { errorHandler } = require('../utils/ErrorHandler');

module.exports = {
    name: 'stats',
    aliases: ['statistik', 'system', 'sistem'],
    description: 'Melihat statistik sistem dan error (hanya untuk administrator)',
    usage: 'ww stats',
    cooldown: 10,
    permissions: ['MANAGE_GUILD'],
    async execute(message, args, gameManager) {
        try {
            // Get error statistics
            const errorStats = errorHandler.getErrorStats();
            
            // Get game manager statistics
            const gameStats = gameManager.getStats();
            
            // Get memory usage
            const memoryUsage = process.memoryUsage();
            const formatBytes = (bytes) => {
                return (bytes / 1024 / 1024).toFixed(2) + ' MB';
            };
            
            // Get uptime
            const uptime = process.uptime();
            const formatUptime = (seconds) => {
                const days = Math.floor(seconds / 86400);
                const hours = Math.floor((seconds % 86400) / 3600);
                const minutes = Math.floor((seconds % 3600) / 60);
                return `${days}d ${hours}h ${minutes}m`;
            };
            
            const embed = {
                color: 0x3498db,
                title: '📊 Statistik Sistem Bot',
                fields: [
                    {
                        name: '🎮 Game Statistics',
                        value: [
                            `Active Games: ${gameStats.activeGames}`,
                            `Active Players: ${gameStats.activePlayers}`,
                            `Total Servers: ${message.client.guilds.cache.size}`
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '⚠️ Error Statistics',
                        value: [
                            `Total Errors: ${errorStats.totalErrors}`,
                            `Error Types: ${Object.keys(errorStats.errorCounts).length}`,
                            Object.keys(errorStats.errorCounts).length > 0 ? 
                                `Most Common: ${Object.entries(errorStats.errorCounts)
                                    .sort(([,a], [,b]) => b - a)[0]?.[0] || 'None'}` : 
                                'No errors recorded'
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '💾 Memory Usage',
                        value: [
                            `RSS: ${formatBytes(memoryUsage.rss)}`,
                            `Heap Used: ${formatBytes(memoryUsage.heapUsed)}`,
                            `Heap Total: ${formatBytes(memoryUsage.heapTotal)}`
                        ].join('\n'),
                        inline: true
                    },
                    {
                        name: '⏱️ System Info',
                        value: [
                            `Uptime: ${formatUptime(uptime)}`,
                            `Node.js: ${process.version}`,
                            `Platform: ${process.platform}`
                        ].join('\n'),
                        inline: true
                    }
                ],
                timestamp: new Date(),
                footer: {
                    text: 'Werewolf Bot System Statistics'
                }
            };
            
            // Add detailed error breakdown if there are errors
            if (Object.keys(errorStats.errorCounts).length > 0) {
                const errorBreakdown = Object.entries(errorStats.errorCounts)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5)
                    .map(([type, count]) => `${type}: ${count}`)
                    .join('\n');
                    
                embed.fields.push({
                    name: '🔍 Error Breakdown (Top 5)',
                    value: errorBreakdown,
                    inline: false
                });
            }
            
            // Add active games details if any
            if (gameStats.activeGames > 0) {
                const gameDetails = gameStats.games
                    .map(game => `${game.guildId}: ${game.players} players (${game.status})`)
                    .slice(0, 5)
                    .join('\n');
                    
                if (gameDetails) {
                    embed.fields.push({
                        name: '🎯 Active Games (Top 5)',
                        value: gameDetails,
                        inline: false
                    });
                }
            }
            
            await message.reply({ embeds: [embed] });
            
        } catch (error) {
            errorHandler.logCommandError(error, 'stats', message.author.id, message.guild.id);
            message.reply('❌ Gagal mengambil statistik sistem.');
        }
    }
};