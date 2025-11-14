const { Events } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
    name: Events.GuildDelete,
    execute(guild) {
        logger.info(`Bot keluar dari server: ${guild.name} (ID: ${guild.id})`);
        
        // Cleanup game data untuk server ini
        const gameManager = guild.client.games;
        if (gameManager && gameManager.hasGame(guild.id)) {
            gameManager.endGame(guild.id, 'Bot removed from server');
            logger.info(`Cleaned up game data for server: ${guild.name}`);
        }
    }
};