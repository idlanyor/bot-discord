const { Events, ActivityType } = require('discord.js');
const { errorHandler, logger } = require('../utils/ErrorHandler');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        try {
            logger.info(`Bot siap! Logged in sebagai ${client.user.tag}`);
            logger.info(`Bot aktif di ${client.guilds.cache.size} server`);
            
            // Set status bot
            client.user.setActivity('Werewolf | ww bantuan', { 
                type: ActivityType.Playing 
            });
            
            // Log informasi tambahan
            logger.info(`Prefix: ${process.env.PREFIX || 'ww'}`);
            
            // Log server information
            client.guilds.cache.forEach(guild => {
                logger.info(`Server: ${guild.name} (${guild.id}) - ${guild.memberCount} members`);
            });
            
            // Inisialisasi game manager
            logger.info('Game Manager initialized and ready');
            
            // Schedule log cleanup (daily)
            setInterval(async () => {
                await errorHandler.cleanupLogs();
            }, 24 * 60 * 60 * 1000); // 24 hours
            
        } catch (error) {
            errorHandler.logError(error, { type: 'bot_ready' });
        }
    }
};