const { EmbedBuilder } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

// Track join times for quick leave detection
const joinTimes = new Map();

// Track joins per minute for mass join detection
const joinCounts = new Map();

// Track message patterns for spam detection
const messagePatterns = new Map();

module.exports = {
    name: 'suspiciousActivity',
    
    // Initialize suspicious activity tracking
    init(client) {
        // Track member joins
        client.on('guildMemberAdd', async (member) => {
            await this.handleMemberJoin(member);
        });
        
        // Track member leaves (quick leave detection)
        client.on('guildMemberRemove', async (member) => {
            await this.handleMemberLeave(member);
        });
        
        // Track messages for spam detection
        client.on('messageCreate', async (message) => {
            if (!message.guild || message.author.bot) return;
            await this.handleMessageSpam(message);
        });
        
        // Clean up old data every 10 minutes
        setInterval(() => {
            this.cleanupOldData();
        }, 10 * 60 * 1000);
        
        logger.info('Suspicious activity tracking initialized');
    },
    
    async handleMemberJoin(member) {
        try {
            const guildId = member.guild.id;
            const userId = member.user.id;
            const now = Date.now();
            
            // Record join time for quick leave detection
            if (!joinTimes.has(guildId)) {
                joinTimes.set(guildId, new Map());
            }
            joinTimes.get(guildId).set(userId, now);
            
            // Track joins per minute for mass join detection
            const minuteKey = `${guildId}-${Math.floor(now / 60000)}`;
            if (!joinCounts.has(minuteKey)) {
                joinCounts.set(minuteKey, []);
            }
            joinCounts.get(minuteKey).push({
                userId,
                timestamp: now,
                username: member.user.username,
                accountAge: now - member.user.createdTimestamp
            });
            
            // Check for mass join activity
            await this.checkMassJoin(member.guild, minuteKey);
            
            // Check for suspicious account patterns
            await this.checkSuspiciousAccount(member);
            
        } catch (error) {
            logger.error('Error handling member join for suspicious activity:', error);
        }
    },
    
    async handleMemberLeave(member) {
        try {
            const guildId = member.guild.id;
            const userId = member.user.id;
            const now = Date.now();
            
            // Check if this was a quick leave
            if (joinTimes.has(guildId) && joinTimes.get(guildId).has(userId)) {
                const joinTime = joinTimes.get(guildId).get(userId);
                const membershipDuration = now - joinTime;
                
                // Quick leave if less than 5 minutes
                if (membershipDuration < 5 * 60 * 1000) {
                    await this.reportQuickLeave(member, membershipDuration);
                }
                
                // Clean up join time record
                joinTimes.get(guildId).delete(userId);
            }
            
        } catch (error) {
            logger.error('Error handling member leave for suspicious activity:', error);
        }
    },
    
    async handleMessageSpam(message) {
        try {
            const guildId = message.guild.id;
            const userId = message.author.id;
            const now = Date.now();
            const content = message.content.toLowerCase();
            
            // Track message patterns
            const userKey = `${guildId}-${userId}`;
            if (!messagePatterns.has(userKey)) {
                messagePatterns.set(userKey, []);
            }
            
            const userMessages = messagePatterns.get(userKey);
            userMessages.push({
                content,
                timestamp: now,
                channelId: message.channel.id
            });
            
            // Keep only last 10 messages
            if (userMessages.length > 10) {
                userMessages.shift();
            }
            
            // Check for spam patterns
            await this.checkSpamPatterns(message, userMessages);
            
        } catch (error) {
            logger.error('Error handling message spam detection:', error);
        }
    },
    
    async checkMassJoin(guild, minuteKey) {
        try {
            const joins = joinCounts.get(minuteKey) || [];
            
            // Alert if more than 5 joins per minute
            if (joins.length >= 5) {
                const serverConfig = new ServerConfig();
                const config = await serverConfig.getServerConfig(guild.id);
                
                // Check for suspicious patterns in the joins
                const newAccounts = joins.filter(join => join.accountAge < 7 * 24 * 60 * 60 * 1000); // Less than 7 days old
                const similarNames = this.findSimilarNames(joins.map(j => j.username));
                
                const suspiciousLevel = this.calculateSuspiciousLevel({
                    totalJoins: joins.length,
                    newAccounts: newAccounts.length,
                    similarNames: similarNames.length
                });
                
                if (suspiciousLevel >= 3) {
                    await this.reportMassJoin(guild, joins, suspiciousLevel, config);
                }
            }
            
        } catch (error) {
            logger.error('Error checking mass join:', error);
        }
    },
    
    async checkSuspiciousAccount(member) {
        try {
            const accountAge = Date.now() - member.user.createdTimestamp;
            const username = member.user.username;
            
            let suspiciousFlags = [];
            
            // Very new account (less than 1 day)
            if (accountAge < 24 * 60 * 60 * 1000) {
                suspiciousFlags.push('Very new account (< 1 day)');
            }
            
            // Suspicious username patterns
            if (this.hasSuspiciousUsername(username)) {
                suspiciousFlags.push('Suspicious username pattern');
            }
            
            // No avatar
            if (!member.user.avatar) {
                suspiciousFlags.push('No custom avatar');
            }
            
            // Report if multiple flags
            if (suspiciousFlags.length >= 2) {
                await this.reportSuspiciousAccount(member, suspiciousFlags);
            }
            
        } catch (error) {
            logger.error('Error checking suspicious account:', error);
        }
    },
    
    async checkSpamPatterns(message, userMessages) {
        try {
            const now = Date.now();
            const recentMessages = userMessages.filter(msg => now - msg.timestamp < 60000); // Last minute
            
            // Check for rapid messaging (more than 5 messages per minute)
            if (recentMessages.length >= 5) {
                await this.reportSpamActivity(message, 'rapid_messaging', recentMessages.length);
                return;
            }
            
            // Check for repeated content
            const contentCounts = {};
            recentMessages.forEach(msg => {
                contentCounts[msg.content] = (contentCounts[msg.content] || 0) + 1;
            });
            
            for (const [content, count] of Object.entries(contentCounts)) {
                if (count >= 3 && content.length > 5) {
                    await this.reportSpamActivity(message, 'repeated_content', count);
                    return;
                }
            }
            
            // Check for cross-channel spam
            const channels = new Set(recentMessages.map(msg => msg.channelId));
            if (channels.size >= 3 && recentMessages.length >= 4) {
                await this.reportSpamActivity(message, 'cross_channel_spam', channels.size);
            }
            
        } catch (error) {
            logger.error('Error checking spam patterns:', error);
        }
    },
    
    async reportQuickLeave(member, duration) {
        try {
            const serverConfig = new ServerConfig();
            const config = await serverConfig.getServerConfig(member.guild.id);
            
            const durationText = this.formatDuration(duration);
            
            // Log to moderation logs
            await serverConfig.addModerationLog(
                member.guild.id,
                member.user.id,
                member.client.user.id,
                'suspicious_activity',
                `Quick leave detected - stayed for ${durationText}`
            );
            
            // Send alert to mod log channel if configured
            if (config.moderation?.log_channel) {
                const channel = member.guild.channels.cache.get(config.moderation.log_channel);
                if (channel) {
                    const embed = new EmbedBuilder()
                        .setTitle('🏃 Quick Leave Detected')
                        .setDescription(`**${member.user.username}** left the server very quickly`)
                        .addFields(
                            { name: '👤 User', value: `${member.user.username} (${member.user.id})`, inline: true },
                            { name: '⏱️ Duration', value: durationText, inline: true },
                            { name: '📅 Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }
                        )
                        .setColor('#e67e22')
                        .setTimestamp();
                    
                    await channel.send({ embeds: [embed] }).catch(() => {});
                }
            }
            
            logger.warn(`Quick leave detected: ${member.user.username} (${member.user.id}) in ${member.guild.name} - Duration: ${durationText}`);
            
        } catch (error) {
            logger.error('Error reporting quick leave:', error);
        }
    },
    
    async reportMassJoin(guild, joins, suspiciousLevel, config) {
        try {
            const serverConfig = new ServerConfig();
            
            // Log to moderation logs
            await serverConfig.addModerationLog(
                guild.id,
                'system',
                guild.client.user.id,
                'suspicious_activity',
                `Mass join detected - ${joins.length} users joined in 1 minute (Suspicion Level: ${suspiciousLevel}/5)`
            );
            
            // Send alert to mod log channel if configured
            if (config.moderation?.log_channel) {
                const channel = guild.channels.cache.get(config.moderation.log_channel);
                if (channel) {
                    const embed = new EmbedBuilder()
                        .setTitle('👥 Mass Join Detected')
                        .setDescription(`**${joins.length} users** joined within 1 minute`)
                        .addFields(
                            { name: '📊 Suspicion Level', value: `${suspiciousLevel}/5`, inline: true },
                            { name: '🆕 New Accounts', value: `${joins.filter(j => j.accountAge < 7 * 24 * 60 * 60 * 1000).length}`, inline: true },
                            { name: '⏰ Time', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true }
                        )
                        .setColor(suspiciousLevel >= 4 ? '#e74c3c' : '#e67e22')
                        .setTimestamp();
                    
                    // Add user list if not too many
                    if (joins.length <= 10) {
                        const userList = joins.map(join => `• ${join.username} (${join.userId})`).join('\n');
                        embed.addFields({ name: '👤 Users', value: userList, inline: false });
                    }
                    
                    await channel.send({ embeds: [embed] }).catch(() => {});
                }
            }
            
            logger.warn(`Mass join detected in ${guild.name}: ${joins.length} users, suspicion level ${suspiciousLevel}`);
            
        } catch (error) {
            logger.error('Error reporting mass join:', error);
        }
    },
    
    async reportSuspiciousAccount(member, flags) {
        try {
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            const config = await serverConfig.getServerConfig(member.guild.id);
            
            // Fix parameter mismatch
            await serverConfig.addModerationLog(
                member.guild.id,                                    // guildId ✓
                member.user.id,                                     // userId ✓
                member.client.user.id,                              // moderatorId ✓
                'suspicious_activity',                              // action ✓
                `Suspicious account detected: ${flags.join(', ')}`  // reason ✓
                // duration default null ✓
            );
            
            // Send alert to mod log channel if configured
            if (config.moderation?.log_channel) {
                const channel = member.guild.channels.cache.get(config.moderation.log_channel);
                if (channel) {
                    const embed = new EmbedBuilder()
                        .setTitle('🚨 Suspicious Account Detected')
                        .setDescription(`**${member.user.username}** joined with suspicious characteristics`)
                        .addFields(
                            { name: '👤 User', value: `${member.user.username} (${member.user.id})`, inline: true },
                            { name: '📅 Account Age', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
                            { name: '🚩 Flags', value: flags.map(flag => `• ${flag}`).join('\n'), inline: false }
                        )
                        .setColor('#e74c3c')
                        .setTimestamp()
                        .setThumbnail(member.user.displayAvatarURL());
                    
                    await channel.send({ embeds: [embed] }).catch(() => {});
                }
            }
            
        } catch (error) {
            logger.error('Error reporting suspicious account:', error);
        }
    },
    
    async reportSpamActivity(message, type, count) {
        try {
            const serverConfig = new ServerConfig();
            const config = await serverConfig.getServerConfig(message.guild.id);
            
            const typeDescriptions = {
                'rapid_messaging': `Rapid messaging - ${count} messages in 1 minute`,
                'repeated_content': `Repeated content - same message ${count} times`,
                'cross_channel_spam': `Cross-channel spam - ${count} channels`
            };
            
            // Log to moderation logs
            await serverConfig.addModerationLog(
                message.guild.id,
                message.author.id,
                message.client.user.id,
                'suspicious_activity',
                typeDescriptions[type] || `Spam detected: ${type}`
            );
            
            // Send alert to mod log channel if configured
            if (config.moderation?.log_channel) {
                const channel = message.guild.channels.cache.get(config.moderation.log_channel);
                if (channel) {
                    const embed = new EmbedBuilder()
                        .setTitle('📢 Spam Activity Detected')
                        .setDescription(`**${message.author.username}** is showing spam behavior`)
                        .addFields(
                            { name: '👤 User', value: `${message.author.username} (${message.author.id})`, inline: true },
                            { name: '📍 Channel', value: `<#${message.channel.id}>`, inline: true },
                            { name: '🚨 Type', value: typeDescriptions[type], inline: false }
                        )
                        .setColor('#f39c12')
                        .setTimestamp();
                    
                    await channel.send({ embeds: [embed] }).catch(() => {});
                }
            }
            
        } catch (error) {
            logger.error('Error reporting spam activity:', error);
        }
    },
    
    findSimilarNames(usernames) {
        const similar = [];
        for (let i = 0; i < usernames.length; i++) {
            for (let j = i + 1; j < usernames.length; j++) {
                if (this.calculateSimilarity(usernames[i], usernames[j]) > 0.7) {
                    similar.push([usernames[i], usernames[j]]);
                }
            }
        }
        return similar;
    },
    
    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    },
    
    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    },
    
    calculateSuspiciousLevel(data) {
        let level = 0;
        
        // Base level from join count
        if (data.totalJoins >= 10) level += 2;
        else if (data.totalJoins >= 7) level += 1;
        
        // Add level for new accounts
        if (data.newAccounts >= data.totalJoins * 0.8) level += 2;
        else if (data.newAccounts >= data.totalJoins * 0.5) level += 1;
        
        // Add level for similar names
        if (data.similarNames >= 3) level += 1;
        
        return Math.min(level, 5);
    },
    
    hasSuspiciousUsername(username) {
        const suspiciousPatterns = [
            /^[a-z]+\d{4,}$/i, // Letters followed by many numbers
            /^user\d+$/i, // "user" followed by numbers
            /^[a-z]{1,3}\d{8,}$/i, // Very short letters with many numbers
            /discord/i, // Contains "discord"
            /admin|mod|owner/i, // Impersonation attempts
            /^[a-z]\d[a-z]\d/i // Alternating letters and numbers
        ];
        
        return suspiciousPatterns.some(pattern => pattern.test(username));
    },
    
    formatDuration(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    },
    
    cleanupOldData() {
        const now = Date.now();
        const oneHourAgo = now - 60 * 60 * 1000;
        const tenMinutesAgo = now - 10 * 60 * 1000;
        
        // Clean up join times older than 1 hour
        for (const [guildId, guildJoinTimes] of joinTimes.entries()) {
            for (const [userId, joinTime] of guildJoinTimes.entries()) {
                if (joinTime < oneHourAgo) {
                    guildJoinTimes.delete(userId);
                }
            }
            if (guildJoinTimes.size === 0) {
                joinTimes.delete(guildId);
            }
        }
        
        // Clean up join counts older than 10 minutes
        for (const [minuteKey, joins] of joinCounts.entries()) {
            const [, minute] = minuteKey.split('-');
            if (parseInt(minute) * 60000 < tenMinutesAgo) {
                joinCounts.delete(minuteKey);
            }
        }
        
        // Clean up message patterns older than 10 minutes
        for (const [userKey, messages] of messagePatterns.entries()) {
            const filteredMessages = messages.filter(msg => msg.timestamp > tenMinutesAgo);
            if (filteredMessages.length === 0) {
                messagePatterns.delete(userKey);
            } else {
                messagePatterns.set(userKey, filteredMessages);
            }
        }
    }
};