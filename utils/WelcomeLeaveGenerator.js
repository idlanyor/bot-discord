const { WelcomeLeave } = require('canvafy');
const { AttachmentBuilder } = require('discord.js');
const logger = require('./logger');
const path = require('path');
const fs = require('fs-extra');

class WelcomeLeaveGenerator {
    constructor() {
        this.tempDir = path.join(__dirname, '..', 'temp');
        this.ensureTempDir();
    }

    async ensureTempDir() {
        try {
            await fs.ensureDir(this.tempDir);
        } catch (error) {
            logger.error('Failed to create temp directory:', error);
        }
    }

    /**
     * Generate welcome card using Canvafy
     * @param {Object} options - Welcome card options
     * @param {Object} options.user - Discord user object
     * @param {Object} options.guild - Discord guild object
     * @param {string} options.message - Custom welcome message
     * @param {string} options.color - Card color theme
     * @param {string} options.background - Background image URL (optional)
     * @returns {AttachmentBuilder} Discord attachment
     */
    async generateWelcomeCard(options) {
        try {
            const {
                user,
                guild,
                message = `Selamat datang ${user.displayName} di ${guild.name}! 🎉`,
                color = '#00ff00',
                background = null
            } = options;

            // Get user avatar URL
            const avatarURL = user.displayAvatarURL({ 
                extension: 'png', 
                size: 256 
            });

            // Create welcome card configuration
            const welcomeCard = new WelcomeLeave()
                .setAvatar(avatarURL)
                .setDisplayName(user.displayName)
                .setUsername(user.username)
                .setMemberCount(guild.memberCount)
                .setGuildName(guild.name)
                .setColorBackground(color)
                .setMessage(message)
                .setType('welcome');

            // Set background if provided
            if (background) {
                welcomeCard.setBackground(background);
            }

            // Generate the image
            const buffer = await welcomeCard.build();
            
            // Create attachment
            const attachment = new AttachmentBuilder(buffer, {
                name: `welcome-${user.id}.png`
            });

            logger.info(`Generated welcome card for user ${user.username} in guild ${guild.name}`);
            return attachment;

        } catch (error) {
            logger.error('Failed to generate welcome card:', error);
            throw error;
        }
    }

    /**
     * Generate leave card using Canvafy
     * @param {Object} options - Leave card options
     * @param {Object} options.user - Discord user object
     * @param {Object} options.guild - Discord guild object
     * @param {string} options.message - Custom leave message
     * @param {string} options.color - Card color theme
     * @param {Date} options.joinedAt - When user joined the server
     * @param {string} options.background - Background image URL (optional)
     * @returns {AttachmentBuilder} Discord attachment
     */
    async generateLeaveCard(options) {
        try {
            const {
                user,
                guild,
                message = `Selamat tinggal ${user.displayName}! Terima kasih telah bergabung. 👋`,
                color = '#ff6b6b',
                joinedAt = null,
                background = null
            } = options;

            // Calculate membership duration
            let membershipDuration = 'Tidak diketahui';
            if (joinedAt) {
                const duration = Date.now() - joinedAt.getTime();
                const days = Math.floor(duration / (1000 * 60 * 60 * 24));
                const hours = Math.floor((duration % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                
                if (days > 0) {
                    membershipDuration = `${days} hari${hours > 0 ? ` ${hours} jam` : ''}`;
                } else if (hours > 0) {
                    membershipDuration = `${hours} jam`;
                } else {
                    membershipDuration = 'Kurang dari 1 jam';
                }
            }

            // Get user avatar URL
            const avatarURL = user.displayAvatarURL({ 
                extension: 'png', 
                size: 256 
            });

            // Create leave card configuration
            const leaveCard = new WelcomeLeave()
                .setAvatar(avatarURL)
                .setDisplayName(user.displayName)
                .setUsername(user.username)
                .setMemberCount(guild.memberCount)
                .setGuildName(guild.name)
                .setColorBackground(color)
                .setMessage(message)
                .setType('leave');

            // Set background if provided
            if (background) {
                leaveCard.setBackground(background);
            }

            // Generate the image
            const buffer = await leaveCard.build();
            
            // Create attachment
            const attachment = new AttachmentBuilder(buffer, {
                name: `leave-${user.id}.png`
            });

            logger.info(`Generated leave card for user ${user.username} in guild ${guild.name}`);
            return attachment;

        } catch (error) {
            logger.error('Failed to generate leave card:', error);
            throw error;
        }
    }

    /**
     * Generate custom card with advanced options
     * @param {Object} options - Advanced card options
     * @returns {AttachmentBuilder} Discord attachment
     */
    async generateCustomCard(options) {
        try {
            const {
                user,
                guild,
                type = 'welcome',
                message,
                color = type === 'welcome' ? '#00ff00' : '#ff6b6b',
                background = null,
                overlay = null,
                font = 'Arial',
                textColor = '#ffffff',
                borderColor = null,
                borderWidth = 0,
                joinedAt = null
            } = options;

            const avatarURL = user.displayAvatarURL({ 
                extension: 'png', 
                size: 256 
            });

            const card = new WelcomeLeave()
                .setAvatar(avatarURL)
                .setDisplayName(user.displayName)
                .setUsername(user.username)
                .setMemberCount(guild.memberCount)
                .setGuildName(guild.name)
                .setColorBackground(color)
                .setMessage(message)
                .setType(type);

            // Apply advanced customizations
            if (background) {
                card.setBackground(background);
            }

            if (overlay) {
                card.setOverlay(overlay);
            }

            if (borderColor && borderWidth > 0) {
                card.setBorder(borderColor, borderWidth);
            }

            // Generate the image
            const buffer = await card.build();
            
            // Create attachment
            const attachment = new AttachmentBuilder(buffer, {
                name: `${type}-${user.id}-custom.png`
            });

            logger.info(`Generated custom ${type} card for user ${user.username} in guild ${guild.name}`);
            return attachment;

        } catch (error) {
            logger.error('Failed to generate custom card:', error);
            throw error;
        }
    }

    /**
     * Generate rank card for user
     * @param {Object} options - Rank card options
     * @returns {AttachmentBuilder} Discord attachment
     */
    async generateRankCard(options) {
        try {
            const {
                user,
                level = 1,
                xp = 0,
                maxXp = 100,
                rank = 1,
                color = '#7289da',
                background = null
            } = options;

            const avatarURL = user.displayAvatarURL({ 
                extension: 'png', 
                size: 256 
            });

            // Note: This is a placeholder for rank card generation
            // Canvafy might have different methods for rank cards
            const rankCard = new WelcomeLeave()
                .setAvatar(avatarURL)
                .setDisplayName(user.displayName)
                .setUsername(user.username)
                .setColorBackground(color)
                .setMessage(`Level ${level} • Rank #${rank}\nXP: ${xp}/${maxXp}`)
                .setType('welcome'); // Using welcome type as base

            if (background) {
                rankCard.setBackground(background);
            }

            const buffer = await rankCard.build();
            
            const attachment = new AttachmentBuilder(buffer, {
                name: `rank-${user.id}.png`
            });

            logger.info(`Generated rank card for user ${user.username}`);
            return attachment;

        } catch (error) {
            logger.error('Failed to generate rank card:', error);
            throw error;
        }
    }

    /**
     * Clean up temporary files
     */
    async cleanup() {
        try {
            const files = await fs.readdir(this.tempDir);
            const now = Date.now();
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours

            for (const file of files) {
                const filePath = path.join(this.tempDir, file);
                const stats = await fs.stat(filePath);
                
                if (now - stats.mtime.getTime() > maxAge) {
                    await fs.remove(filePath);
                    logger.info(`Cleaned up old temp file: ${file}`);
                }
            }
        } catch (error) {
            logger.error('Failed to cleanup temp files:', error);
        }
    }

    /**
     * Validate image URL
     * @param {string} url - Image URL to validate
     * @returns {boolean} Whether URL is valid
     */
    isValidImageUrl(url) {
        if (!url || typeof url !== 'string') return false;
        
        const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const urlLower = url.toLowerCase();
        
        return validExtensions.some(ext => urlLower.includes(ext)) || 
               url.startsWith('http://') || 
               url.startsWith('https://');
    }

    /**
     * Get color from hex string or return default
     * @param {string} color - Color hex string
     * @param {string} defaultColor - Default color if invalid
     * @returns {string} Valid color hex string
     */
    validateColor(color, defaultColor = '#7289da') {
        if (!color || typeof color !== 'string') return defaultColor;
        
        // Check if it's a valid hex color
        const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
        return hexRegex.test(color) ? color : defaultColor;
    }
}

module.exports = WelcomeLeaveGenerator;