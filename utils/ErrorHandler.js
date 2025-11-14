const winston = require('winston');
const path = require('path');

// Configure winston logger
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp({
            format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'werewolf-bot' },
    transports: [
        // Write all logs with level 'error' and below to error.log
        new winston.transports.File({ 
            filename: path.join(__dirname, '../logs/error.log'), 
            level: 'error',
            maxsize: 5242880, // 5MB
            maxFiles: 5
        }),
        // Write all logs with level 'info' and below to combined.log
        new winston.transports.File({ 
            filename: path.join(__dirname, '../logs/combined.log'),
            maxsize: 5242880, // 5MB
            maxFiles: 5
        }),
        // Write to console in development
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        })
    ]
});

class ErrorHandler {
    constructor() {
        this.logger = logger;
        this.errorCounts = new Map();
        this.setupGlobalHandlers();
    }

    setupGlobalHandlers() {
        // Handle uncaught exceptions
        process.on('uncaughtException', (error) => {
            this.logger.error('Uncaught Exception:', error);
            // Graceful shutdown
            process.exit(1);
        });

        // Handle unhandled promise rejections
        process.on('unhandledRejection', (reason, promise) => {
            this.logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
        });
    }

    // Log different types of errors
    logError(error, context = {}) {
        const errorInfo = {
            message: error.message,
            stack: error.stack,
            name: error.name,
            context: context,
            timestamp: new Date().toISOString()
        };

        this.logger.error('Application Error:', errorInfo);
        this.incrementErrorCount(error.name);
    }

    logGameError(error, gameId, userId = null, action = null) {
        const context = {
            type: 'game_error',
            gameId: gameId,
            userId: userId,
            action: action
        };

        this.logError(error, context);
    }

    logCommandError(error, commandName, userId, guildId) {
        const context = {
            type: 'command_error',
            command: commandName,
            userId: userId,
            guildId: guildId
        };

        this.logError(error, context);
    }

    logDiscordError(error, event = null) {
        const context = {
            type: 'discord_error',
            event: event
        };

        this.logError(error, context);
    }

    // Log warnings
    logWarning(message, context = {}) {
        this.logger.warn(message, context);
    }

    // Log info
    logInfo(message, context = {}) {
        this.logger.info(message, context);
    }

    // Log debug info
    logDebug(message, context = {}) {
        this.logger.debug(message, context);
    }

    // Track error frequency
    incrementErrorCount(errorType) {
        const count = this.errorCounts.get(errorType) || 0;
        this.errorCounts.set(errorType, count + 1);
    }

    // Get error statistics
    getErrorStats() {
        return {
            errorCounts: Object.fromEntries(this.errorCounts),
            totalErrors: Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0)
        };
    }

    // Handle Discord API errors specifically
    handleDiscordAPIError(error, context = {}) {
        if (error.code) {
            switch (error.code) {
                case 10008: // Unknown Message
                    this.logWarning('Attempted to interact with unknown message', context);
                    return 'Pesan tidak ditemukan.';
                case 10013: // Unknown User
                    this.logWarning('Attempted to interact with unknown user', context);
                    return 'Pengguna tidak ditemukan.';
                case 50013: // Missing Permissions
                    this.logWarning('Bot missing permissions', context);
                    return 'Bot tidak memiliki izin yang diperlukan.';
                case 50035: // Invalid Form Body
                    this.logError(error, { ...context, type: 'invalid_form' });
                    return 'Data yang dikirim tidak valid.';
                default:
                    this.logDiscordError(error);
                    return 'Terjadi kesalahan Discord API.';
            }
        }
        
        this.logDiscordError(error);
        return 'Terjadi kesalahan tidak dikenal.';
    }

    // Handle game-specific errors
    handleGameError(error, gameContext = {}) {
        const errorMessage = error.message.toLowerCase();
        
        if (errorMessage.includes('game sudah dimulai')) {
            return '❌ Game sudah dimulai.';
        }
        if (errorMessage.includes('tidak ada game')) {
            return '❌ Tidak ada game yang sedang berlangsung.';
        }
        if (errorMessage.includes('pemain sudah terdaftar')) {
            return '❌ Anda sudah terdaftar dalam game ini.';
        }
        if (errorMessage.includes('game penuh')) {
            return '❌ Game sudah penuh.';
        }
        if (errorMessage.includes('minimal') && errorMessage.includes('pemain')) {
            return '❌ Jumlah pemain belum mencukupi untuk memulai game.';
        }
        if (errorMessage.includes('bukan fase')) {
            return '❌ Aksi tidak dapat dilakukan pada fase ini.';
        }
        if (errorMessage.includes('sudah vote')) {
            return '❌ Anda sudah memberikan vote.';
        }
        if (errorMessage.includes('tidak dapat vote diri sendiri')) {
            return '❌ Anda tidak dapat vote diri sendiri.';
        }
        
        // Log unexpected game errors
        this.logGameError(error, gameContext.gameId, gameContext.userId, gameContext.action);
        return '❌ Terjadi kesalahan dalam game. Silakan coba lagi.';
    }

    // Create user-friendly error messages
    createUserMessage(error, context = {}) {
        if (error.name === 'DiscordAPIError') {
            return this.handleDiscordAPIError(error, context);
        }
        
        if (context.type === 'game') {
            return this.handleGameError(error, context);
        }
        
        // Generic error handling
        this.logError(error, context);
        return '❌ Terjadi kesalahan. Silakan coba lagi atau hubungi administrator.';
    }

    // Cleanup old logs
    async cleanupLogs() {
        try {
            const fs = require('fs-extra');
            const logsDir = path.join(__dirname, '../logs');
            
            if (await fs.pathExists(logsDir)) {
                const files = await fs.readdir(logsDir);
                const now = Date.now();
                const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
                
                for (const file of files) {
                    const filePath = path.join(logsDir, file);
                    const stats = await fs.stat(filePath);
                    
                    if (now - stats.mtime.getTime() > maxAge) {
                        await fs.remove(filePath);
                        this.logInfo(`Cleaned up old log file: ${file}`);
                    }
                }
            }
        } catch (error) {
            this.logger.error('Error cleaning up logs:', error);
        }
    }
}

// Create singleton instance
const errorHandler = new ErrorHandler();

// Export both the class and instance
module.exports = {
    ErrorHandler,
    errorHandler,
    logger
};