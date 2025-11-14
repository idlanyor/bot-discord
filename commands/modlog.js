const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'modlog',
        description: 'Lihat log moderasi dan aktivitas mencurigakan',
        usage: 'modlog [user] [action] [limit]',
        aliases: ['logs', 'modlogs', 'activity'],
        cooldown: 5
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Anda harus memiliki permission Moderate Members untuk menggunakan command ini!');
            }
            
            const serverConfig = new ServerConfig();
            
            // Parse arguments
            let targetUser = null;
            let actionFilter = null;
            let limit = 10;
            
            for (const arg of args) {
                // Check if it's a user mention or ID
                if (arg.match(/^<@!?\d+>$/) || arg.match(/^\d{17,19}$/)) {
                    const userId = arg.replace(/[<@!>]/g, '');
                    try {
                        targetUser = await message.client.users.fetch(userId);
                    } catch (error) {
                        return message.reply('❌ User tidak ditemukan!');
                    }
                }
                // Check if it's an action filter
                else if (['kick', 'ban', 'unban', 'mute', 'unmute', 'warn', 'clear', 'banned_words'].includes(arg.toLowerCase())) {
                    actionFilter = arg.toLowerCase();
                }
                // Check if it's a limit number
                else if (!isNaN(parseInt(arg)) && parseInt(arg) > 0 && parseInt(arg) <= 50) {
                    limit = parseInt(arg);
                }
            }
            
            // If no arguments, show recent logs
            if (args.length === 0) {
                return await this.showRecentLogs(message, serverConfig, limit);
            }
            
            // Show filtered logs
            return await this.showFilteredLogs(message, serverConfig, targetUser, actionFilter, limit);
            
        } catch (error) {
            logger.error('Error in modlog command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat mengakses moderation logs. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    },
    
    async showRecentLogs(message, serverConfig, limit) {
        const logs = await serverConfig.getModerationLogs(message.guild.id, limit);
        
        const embed = new EmbedBuilder()
            .setTitle(`📋 Recent Moderation Logs - ${message.guild.name}`)
            .setColor('#3498db')
            .setTimestamp();
        
        if (logs.length === 0) {
            embed.setDescription('✅ Tidak ada log moderasi yang ditemukan.');
            return await message.reply({ embeds: [embed] });
        }
        
        embed.setDescription(`**Showing ${logs.length} most recent logs**\n\n`);
        
        let logText = '';
        for (let i = 0; i < Math.min(10, logs.length); i++) {
            const log = logs[i];
            const logEntry = await this.formatLogEntry(log, message.client);
            logText += logEntry + '\n';
        }
        
        embed.addFields({
            name: '📋 Recent Activity',
            value: logText || 'No recent activity',
            inline: false
        });
        
        // Add statistics
        const stats = await this.getLogStatistics(message.guild.id, serverConfig);
        embed.addFields({
            name: '📊 Statistics (Last 7 Days)',
            value: 
                `**Total Actions:** ${stats.total}\n` +
                `**Warnings:** ${stats.warnings}\n` +
                `**Kicks:** ${stats.kicks}\n` +
                `**Bans:** ${stats.bans}\n` +
                `**Mutes:** ${stats.mutes}\n` +
                `**Message Deletions:** ${stats.deletions}`,
            inline: true
        });
        
        embed.setFooter({ text: `Use 'modlog @user' to see user-specific logs • Total logs: ${logs.length}` });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async showFilteredLogs(message, serverConfig, targetUser, actionFilter, limit) {
        let logs;
        
        if (targetUser && actionFilter) {
            logs = await serverConfig.getModerationLogsByUserAndAction(message.guild.id, targetUser.id, actionFilter, limit);
        } else if (targetUser) {
            logs = await serverConfig.getModerationLogsByUser(message.guild.id, targetUser.id, limit);
        } else if (actionFilter) {
            logs = await serverConfig.getModerationLogsByAction(message.guild.id, actionFilter, limit);
        } else {
            logs = await serverConfig.getModerationLogs(message.guild.id, limit);
        }
        
        const embed = new EmbedBuilder()
            .setColor('#3498db')
            .setTimestamp();
        
        // Set title based on filters
        let title = '📋 Moderation Logs';
        if (targetUser && actionFilter) {
            title += ` - ${targetUser.username} (${actionFilter})`;
        } else if (targetUser) {
            title += ` - ${targetUser.username}`;
        } else if (actionFilter) {
            title += ` - ${actionFilter.toUpperCase()}`;
        }
        
        embed.setTitle(title);
        
        if (logs.length === 0) {
            embed.setDescription('✅ Tidak ada log yang ditemukan dengan filter tersebut.');
            return await message.reply({ embeds: [embed] });
        }
        
        embed.setDescription(`**Found ${logs.length} log entries**\n\n`);
        
        // Group logs by date for better organization
        const logsByDate = {};
        logs.forEach(log => {
            const date = new Date(log.timestamp).toDateString();
            if (!logsByDate[date]) {
                logsByDate[date] = [];
            }
            logsByDate[date].push(log);
        });
        
        let fieldCount = 0;
        const maxFields = 8;
        
        for (const [date, dateLogs] of Object.entries(logsByDate)) {
            if (fieldCount >= maxFields) {
                embed.addFields({
                    name: '📋 Info',
                    value: `... dan ${logs.length - (fieldCount * 5)} logs lainnya.\nGunakan filter yang lebih spesifik untuk melihat lebih detail.`,
                    inline: false
                });
                break;
            }
            
            let logText = '';
            for (let i = 0; i < Math.min(5, dateLogs.length); i++) {
                const log = dateLogs[i];
                const logEntry = await this.formatLogEntry(log, message.client, true);
                logText += logEntry + '\n';
            }
            
            if (dateLogs.length > 5) {
                logText += `*... dan ${dateLogs.length - 5} logs lainnya pada hari ini*`;
            }
            
            embed.addFields({
                name: `📅 ${date}`,
                value: logText || 'No logs',
                inline: false
            });
            
            fieldCount++;
        }
        
        embed.setFooter({ text: `Server: ${message.guild.name} • Showing ${Math.min(limit, logs.length)} of ${logs.length} logs` });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async formatLogEntry(log, client, includeDate = false) {
        const time = new Date(log.timestamp).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const date = includeDate ? new Date(log.timestamp).toLocaleDateString('id-ID') + ' ' : '';
        
        let user = 'Unknown User';
        let moderator = 'Unknown';
        
        try {
            const userObj = await client.users.fetch(log.user_id);
            user = userObj.username;
        } catch (error) {
            user = `User ID: ${log.user_id}`;
        }
        
        try {
            const modObj = await client.users.fetch(log.moderator_id);
            moderator = modObj.username;
        } catch (error) {
            moderator = log.moderator_id === client.user.id ? 'AutoMod' : 'Unknown';
        }
        
        // Format action with emoji
        const actionEmojis = {
            'kick': '👢',
            'ban': '🔨',
            'unban': '✅',
            'mute': '🔇',
            'unmute': '🔊',
            'warn': '⚠️',
            'clear': '🗑️',
            'message_deleted_banned_words': '🚫',
            'banned_word_added': '➕',
            'banned_word_removed': '➖',
            'warnings_cleared': '🧹'
        };
        
        const emoji = actionEmojis[log.action] || '📋';
        const action = log.action.replace(/_/g, ' ').toUpperCase();
        
        return `${emoji} **${date}${time}** - ${action}\n` +
               `   User: ${user} | Mod: ${moderator}\n` +
               `   Reason: ${log.reason || 'No reason provided'}`;
    },
    
    async getLogStatistics(guildId, serverConfig) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const logs = await serverConfig.getModerationLogsSince(guildId, sevenDaysAgo);
        
        const stats = {
            total: logs.length,
            warnings: 0,
            kicks: 0,
            bans: 0,
            mutes: 0,
            deletions: 0
        };
        
        logs.forEach(log => {
            switch (log.action) {
                case 'warn':
                    stats.warnings++;
                    break;
                case 'kick':
                    stats.kicks++;
                    break;
                case 'ban':
                    stats.bans++;
                    break;
                case 'mute':
                    stats.mutes++;
                    break;
                case 'clear':
                case 'message_deleted_banned_words':
                    stats.deletions++;
                    break;
            }
        });
        
        return stats;
    }
};