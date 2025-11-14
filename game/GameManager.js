const logger = require('../utils/logger');
const WerewolfGame = require('./WerewolfGame');

class GameManager {
    constructor() {
        this.games = new Map(); // guildId -> WerewolfGame
        this.playerGames = new Map(); // userId -> guildId
        
        logger.info('GameManager initialized');
    }
    
    /**
     * Membuat game baru untuk guild
     * @param {string} guildId - ID guild Discord
     * @param {string} channelId - ID channel untuk game
     * @param {Object} creator - User yang membuat game
     * @returns {WerewolfGame|null} Game instance atau null jika gagal
     */
    createGame(guildId, channelId, creator) {
        if (this.games.has(guildId)) {
            logger.warn(`Attempted to create game in guild ${guildId} but game already exists`);
            return null;
        }
        
        const game = new WerewolfGame(guildId, channelId, creator);
        this.games.set(guildId, game);
        
        logger.info(`New game created in guild ${guildId} by ${creator.tag}`);
        return game;
    }
    
    /**
     * Mendapatkan game untuk guild
     * @param {string} guildId - ID guild Discord
     * @returns {WerewolfGame|null} Game instance atau null jika tidak ada
     */
    getGame(guildId) {
        return this.games.get(guildId) || null;
    }
    
    /**
     * Mengecek apakah guild memiliki game aktif
     * @param {string} guildId - ID guild Discord
     * @returns {boolean} True jika ada game aktif
     */
    hasGame(guildId) {
        return this.games.has(guildId);
    }
    
    /**
     * Menghapus game dari guild
     * @param {string} guildId - ID guild Discord
     * @param {string} reason - Alasan penghapusan
     * @returns {boolean} True jika berhasil dihapus
     */
    endGame(guildId, reason = 'Game ended') {
        const game = this.games.get(guildId);
        if (!game) {
            return false;
        }
        
        // Cleanup player mappings
        for (const playerId of game.players.keys()) {
            this.playerGames.delete(playerId);
        }
        
        // Stop any running timers
        game.cleanup();
        
        // Remove game
        this.games.delete(guildId);
        
        logger.info(`Game ended in guild ${guildId}: ${reason}`);
        return true;
    }
    
    /**
     * Mendapatkan guild ID dari player
     * @param {string} userId - ID user Discord
     * @returns {string|null} Guild ID atau null jika player tidak dalam game
     */
    getPlayerGame(userId) {
        return this.playerGames.get(userId) || null;
    }
    
    /**
     * Menambahkan player ke mapping
     * @param {string} userId - ID user Discord
     * @param {string} guildId - ID guild Discord
     */
    addPlayerMapping(userId, guildId) {
        this.playerGames.set(userId, guildId);
    }
    
    /**
     * Menghapus player dari mapping
     * @param {string} userId - ID user Discord
     */
    removePlayerMapping(userId) {
        this.playerGames.delete(userId);
    }
    
    /**
     * Mendapatkan statistik game manager
     * @returns {Object} Statistik
     */
    getStats() {
        return {
            activeGames: this.games.size,
            activePlayers: this.playerGames.size,
            games: Array.from(this.games.entries()).map(([guildId, game]) => ({
                guildId,
                players: game.players.size,
                phase: game.phase,
                status: game.status
            }))
        };
    }
    
    /**
     * Cleanup semua games (untuk shutdown)
     */
    cleanup() {
        logger.info('Cleaning up all games...');
        
        for (const [guildId, game] of this.games) {
            game.cleanup();
        }
        
        this.games.clear();
        this.playerGames.clear();
        
        logger.info('All games cleaned up');
    }
}

module.exports = GameManager;