const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs-extra');
const logger = require('./logger');

class ServerConfig {
    constructor() {
        if (ServerConfig.instance) {
            return ServerConfig.instance;
        }
        
        this.dbPath = path.join(__dirname, '..', 'data', 'server_config.db');
        this.db = null;
        this.isReady = false;
        this.initPromise = this.init();
        
        ServerConfig.instance = this;
    }

    async init() {
        if (this.isReady) return;
        
        try {
            await fs.ensureDir(path.dirname(this.dbPath));
            this.db = new sqlite3.Database(this.dbPath);
            await this.createTables();
            await this.migrateDatabase();
            this.isReady = true;
            logger.info('ServerConfig initialized successfully');
        } catch (error) {
            logger.error('Failed to initialize server config database:', error);
            throw error;
        }
    }

    async ensureReady() {
        if (!this.isReady) {
            await this.initPromise;
        }
        return this.db;
    }

    createTables() {
        return new Promise((resolve, reject) => {
            const queries = [
                // Server settings table
                `CREATE TABLE IF NOT EXISTS server_settings (
                    guild_id TEXT PRIMARY KEY,
                    welcome_enabled BOOLEAN DEFAULT 0,
                    leave_enabled BOOLEAN DEFAULT 0,
                    welcome_channel_id TEXT,
                    leave_channel_id TEXT,
                    welcome_message TEXT DEFAULT 'Selamat datang {user} di {server}! 🎉',
                    leave_message TEXT DEFAULT 'Selamat tinggal {user}! Terima kasih telah bergabung. 👋',
                    welcome_color TEXT DEFAULT '#00ff00',
                    leave_color TEXT DEFAULT '#ff6b6b',
                    welcome_dm_enabled BOOLEAN DEFAULT 0,
                    welcome_auto_role_id TEXT,
                    welcome_card_color TEXT DEFAULT '#3498db',
                    moderation_enabled BOOLEAN DEFAULT 1,
                    mod_log_channel_id TEXT,
                    auto_mod_enabled BOOLEAN DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`,

                // Moderation settings table
                `CREATE TABLE IF NOT EXISTS moderation_settings (
                    guild_id TEXT PRIMARY KEY,
                    spam_detection BOOLEAN DEFAULT 1,
                    spam_threshold INTEGER DEFAULT 5,
                    spam_time_window INTEGER DEFAULT 10,
                    auto_delete_spam BOOLEAN DEFAULT 1,
                    warn_threshold INTEGER DEFAULT 3,
                    auto_kick_warns INTEGER DEFAULT 5,
                    auto_ban_warns INTEGER DEFAULT 7,
                    link_filter BOOLEAN DEFAULT 0,
                    word_filter BOOLEAN DEFAULT 0,
                    caps_filter BOOLEAN DEFAULT 0,
                    caps_threshold INTEGER DEFAULT 70,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`,

                // Moderation logs table
                `CREATE TABLE IF NOT EXISTS moderation_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    user_id TEXT NOT NULL,
                    moderator_id TEXT NOT NULL,
                    action TEXT NOT NULL,
                    reason TEXT,
                    duration INTEGER,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`,

                // User warnings table
                `CREATE TABLE IF NOT EXISTS user_warnings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    user_id TEXT NOT NULL,
                    moderator_id TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`,

                // Banned words table
                `CREATE TABLE IF NOT EXISTS banned_words (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    word TEXT NOT NULL,
                    severity TEXT DEFAULT 'medium',
                    action TEXT DEFAULT 'delete',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`
            ];

            let completed = 0;
            queries.forEach(query => {
                this.db.run(query, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    completed++;
                    if (completed === queries.length) {
                        resolve();
                    }
                });
            });
        });
    }

    // Server Settings Methods
    async getServerSettings(guildId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM server_settings WHERE guild_id = ?',
                [guildId],
                (err, row) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    if (!row) {
                        // Create default settings
                        this.createDefaultServerSettings(guildId)
                            .then(defaults => resolve(defaults))
                            .catch(reject);
                    } else {
                        resolve(row);
                    }
                }
            );
        });
    }

    async createDefaultServerSettings(guildId) {
        const defaults = {
            guild_id: guildId,
            welcome_enabled: false,
            leave_enabled: false,
            welcome_channel_id: null,
            leave_channel_id: null,
            welcome_message: 'Selamat datang {user} di {server}! 🎉',
            leave_message: 'Selamat tinggal {user}! Terima kasih telah bergabung. 👋',
            welcome_color: '#00ff00',
            leave_color: '#ff6b6b',
            moderation_enabled: true,
            mod_log_channel_id: null,
            auto_mod_enabled: false
        };

        return new Promise((resolve, reject) => {
            this.db.run(
                `INSERT INTO server_settings (
                    guild_id, welcome_enabled, leave_enabled, welcome_channel_id, 
                    leave_channel_id, welcome_message, leave_message, welcome_color, 
                    leave_color, moderation_enabled, mod_log_channel_id, auto_mod_enabled
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    defaults.guild_id, defaults.welcome_enabled, defaults.leave_enabled,
                    defaults.welcome_channel_id, defaults.leave_channel_id, defaults.welcome_message,
                    defaults.leave_message, defaults.welcome_color, defaults.leave_color,
                    defaults.moderation_enabled, defaults.mod_log_channel_id, defaults.auto_mod_enabled
                ],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(defaults);
                }
            );
        });
    }

    async updateServerSettings(guildId, settings) {
        const updateFields = [];
        const values = [];

        Object.keys(settings).forEach(key => {
            if (key !== 'guild_id') {
                updateFields.push(`${key} = ?`);
                values.push(settings[key]);
            }
        });

        values.push(guildId);

        return new Promise((resolve, reject) => {
            this.db.run(
                `UPDATE server_settings SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE guild_id = ?`,
                values,
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    }

    // Moderation Settings Methods
    async getModerationSettings(guildId) {
        return new Promise(async (resolve, reject) => {
            try {
                // Ensure database is ready before proceeding
                await this.ensureReady();

                this.db.get(
                    'SELECT * FROM moderation_settings WHERE guild_id = ?',
                    [guildId],
                    (err, row) => {
                        if (err) {
                            reject(err);
                            return;
                        }

                        if (!row) {
                            this.createDefaultModerationSettings(guildId)
                                .then(defaults => resolve(defaults))
                                .catch(reject);
                        } else {
                            resolve(row);
                        }
                    }
                );
            } catch (error) {
                reject(error);
            }
        });
    }

    async createDefaultModerationSettings(guildId) {
        const defaults = {
            guild_id: guildId,
            spam_detection: true,
            spam_threshold: 5,
            spam_time_window: 10,
            auto_delete_spam: true,
            warn_threshold: 3,
            auto_kick_warns: 5,
            auto_ban_warns: 7,
            link_filter: false,
            word_filter: false,
            caps_filter: false,
            caps_threshold: 70
        };

        return new Promise((resolve, reject) => {
            this.db.run(
                `INSERT INTO moderation_settings (
                    guild_id, spam_detection, spam_threshold, spam_time_window,
                    auto_delete_spam, warn_threshold, auto_kick_warns, auto_ban_warns,
                    link_filter, word_filter, caps_filter, caps_threshold
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    defaults.guild_id, defaults.spam_detection, defaults.spam_threshold,
                    defaults.spam_time_window, defaults.auto_delete_spam, defaults.warn_threshold,
                    defaults.auto_kick_warns, defaults.auto_ban_warns, defaults.link_filter,
                    defaults.word_filter, defaults.caps_filter, defaults.caps_threshold
                ],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(defaults);
                }
            );
        });
    }

    // Moderation Logs Methods
    async addModerationLog(guildId, userId, moderatorId, action, reason = null, duration = null) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO moderation_logs (guild_id, user_id, moderator_id, action, reason, duration) VALUES (?, ?, ?, ?, ?, ?)',
                [guildId, userId, moderatorId, action, reason, duration],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.lastID);
                }
            );
        });
    }

    async getModerationLogs(guildId, limit = 50) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM moderation_logs WHERE guild_id = ? ORDER BY created_at DESC LIMIT ?',
                [guildId, limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    // User Warnings Methods
    async addWarning(guildId, userId, moderatorId, reason) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO user_warnings (guild_id, user_id, moderator_id, reason) VALUES (?, ?, ?, ?)',
                [guildId, userId, moderatorId, reason],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.lastID);
                }
            );
        });
    }

    async getUserWarnings(guildId, userId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM user_warnings WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC',
                [guildId, userId],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async getWarningCount(guildId, userId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT COUNT(*) as count FROM user_warnings WHERE guild_id = ? AND user_id = ?',
                [guildId, userId],
                (err, row) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(row ? row.count : 0);
                }
            );
        });
    }

    // Banned Words Methods
    async addBannedWord(guildId, word, severity = 'medium', action = 'delete') {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO banned_words (guild_id, word, severity, action) VALUES (?, ?, ?, ?)',
                [guildId, word.toLowerCase(), severity, action],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.lastID);
                }
            );
        });
    }

    async getBannedWords(guildId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM banned_words WHERE guild_id = ?',
                [guildId],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async removeBannedWord(guildId, word) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM banned_words WHERE guild_id = ? AND word = ?',
                [guildId, word.toLowerCase()],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    }

    // Advanced Moderation Log Methods
    async getModerationLogsSince(guildId, since) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM moderation_logs WHERE guild_id = ? AND timestamp >= ? ORDER BY timestamp DESC',
                [guildId, since.toISOString()],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async getModerationLogsByUser(guildId, userId, limit = 50) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM moderation_logs WHERE guild_id = ? AND user_id = ? ORDER BY timestamp DESC LIMIT ?',
                [guildId, userId, limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async getModerationLogsByAction(guildId, action, limit = 50) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM moderation_logs WHERE guild_id = ? AND action = ? ORDER BY timestamp DESC LIMIT ?',
                [guildId, action, limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async getModerationLogsByUserAndAction(guildId, userId, action, limit = 50) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM moderation_logs WHERE guild_id = ? AND user_id = ? AND action = ? ORDER BY timestamp DESC LIMIT ?',
                [guildId, userId, action, limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async getTopWarnedUsers(guildId, limit = 10) {
        return new Promise((resolve, reject) => {
            this.db.all(
                `SELECT user_id, COUNT(*) as warning_count 
                 FROM warnings 
                 WHERE guild_id = ? 
                 GROUP BY user_id 
                 ORDER BY warning_count DESC 
                 LIMIT ?`,
                [guildId, limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    async clearUserWarnings(guildId, userId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM warnings WHERE guild_id = ? AND user_id = ?',
                [guildId, userId],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.changes);
                }
            );
        });
    }

    async clearAllBannedWords(guildId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM banned_words WHERE guild_id = ?',
                [guildId],
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.changes);
                }
            );
        });
    }

    // Server Configuration Helper Methods
    async getServerConfig(guildId) {
        try {
            const settings = await this.getServerSettings(guildId);
            const moderation = await this.getModerationSettings(guildId);
            const bannedWords = await this.getBannedWords(guildId);

            return {
                ...settings,
                moderation,
                banned_words: bannedWords.map(bw => bw.word)
            };
        } catch (error) {
            logger.error('Error getting server config:', error);
            return null;
        }
    }

    async updateModerationSettings(guildId, settings) {
        return new Promise((resolve, reject) => {
            const fields = [];
            const values = [];

            if (settings.enabled !== undefined) {
                fields.push('enabled = ?');
                values.push(settings.enabled ? 1 : 0);
            }
            if (settings.moderator_role) {
                fields.push('moderator_role = ?');
                values.push(settings.moderator_role);
            }
            if (settings.log_channel) {
                fields.push('log_channel = ?');
                values.push(settings.log_channel);
            }
            if (settings.dm_on_action !== undefined) {
                fields.push('dm_on_action = ?');
                values.push(settings.dm_on_action ? 1 : 0);
            }
            if (settings.auto_actions) {
                fields.push('auto_actions = ?');
                values.push(JSON.stringify(settings.auto_actions));
            }

            if (fields.length === 0) {
                resolve(false);
                return;
            }

            fields.push('updated_at = CURRENT_TIMESTAMP');
            values.push(guildId);

            this.db.run(
                `UPDATE moderation_settings SET ${fields.join(', ')} WHERE guild_id = ?`,
                values,
                function (err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    }

    // Utility Methods
    async close() {
        if (this.db) {
            return new Promise((resolve) => {
                this.db.close((err) => {
                    if (err) {
                        logger.error('Error closing database:', err);
                    } else {
                        logger.info('Database connection closed');
                    }
                    resolve();
                });
            });
        }
    }

    async migrateDatabase() {
        return new Promise((resolve, reject) => {
            const migrations = [
                'ALTER TABLE server_settings ADD COLUMN welcome_dm_enabled BOOLEAN DEFAULT 0',
                'ALTER TABLE server_settings ADD COLUMN welcome_auto_role_id TEXT',
                'ALTER TABLE server_settings ADD COLUMN welcome_card_color TEXT DEFAULT "#3498db"'
            ];

            let completed = 0;

            migrations.forEach((migration, index) => {
                this.db.run(migration, (err) => {
                    if (err && !err.message.includes('duplicate column name')) {
                        logger.error('Migration error:', err);
                    }
                    completed++;
                    if (completed === migrations.length) {
                        logger.info('Database migration completed');
                        resolve();
                    }
                });
            });
        });
    }
}

// Add static property
ServerConfig.instance = null;

module.exports = ServerConfig;
