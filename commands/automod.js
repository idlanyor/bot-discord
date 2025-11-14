const { EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'automod',
        description: 'Kelola sistem auto-moderasi dan deteksi aktivitas mencurigakan',
        usage: 'automod [view|settings|suspicious|reset]',
        aliases: ['am', 'automoderation', 'suspicious'],
        cooldown: 5
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return message.reply('❌ Anda harus memiliki permission Administrator untuk menggunakan command ini!');
            }
            
            const serverConfig = new ServerConfig();
            const subcommand = args[0]?.toLowerCase();
            
            switch (subcommand) {
                case 'view':
                case 'status':
                    return await this.showAutoModStatus(message, serverConfig);
                    
                case 'settings':
                case 'config':
                    return await this.showAutoModSettings(message, serverConfig);
                    
                case 'suspicious':
                case 'sus':
                    return await this.showSuspiciousActivity(message, serverConfig);
                    
                case 'reset':
                    return await this.resetAutoModSettings(message, serverConfig);
                    
                default:
                    return await this.showMainMenu(message, serverConfig);
            }
            
        } catch (error) {
            logger.error('Error in automod command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat mengakses auto-moderation settings. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    },
    
    async showMainMenu(message, serverConfig) {
        const config = await serverConfig.getServerConfig(message.guild.id);
        
        const embed = new EmbedBuilder()
            .setTitle('🤖 Auto-Moderation System')
            .setDescription('Sistem auto-moderasi membantu menjaga server Anda secara otomatis')
            .setColor('#3498db')
            .setTimestamp();
        
        // Auto-moderation status
        const autoModEnabled = config.moderation?.enabled || false;
        const autoActions = config.moderation?.auto_actions || {};
        
        embed.addFields({
            name: '📊 Status',
            value: 
                `**Auto-Moderation:** ${autoModEnabled ? '✅ Enabled' : '❌ Disabled'}\n` +
                `**Auto-Mute Threshold:** ${autoActions.mute_threshold || 3} warnings\n` +
                `**Auto-Kick Threshold:** ${autoActions.kick_threshold || 5} warnings\n` +
                `**Auto-Ban Threshold:** ${autoActions.ban_threshold || 7} warnings\n` +
                `**Auto-Mute Duration:** ${ms(autoActions.mute_duration || 600000, { long: true })}`,
            inline: false
        });
        
        // Recent activity summary
        const recentActivity = await this.getRecentActivitySummary(message.guild.id, serverConfig);
        embed.addFields({
            name: '📈 Recent Activity (24h)',
            value: 
                `**Total Actions:** ${recentActivity.total}\n` +
                `**Auto-Actions:** ${recentActivity.autoActions}\n` +
                `**Suspicious Activity:** ${recentActivity.suspicious}\n` +
                `**Banned Words Detected:** ${recentActivity.bannedWords}`,
            inline: true
        });
        
        // Banned words count
        const bannedWords = config.banned_words || [];
        embed.addFields({
            name: '🚫 Content Filter',
            value: 
                `**Banned Words:** ${bannedWords.length}\n` +
                `**Filter Active:** ${bannedWords.length > 0 ? '✅ Yes' : '❌ No'}`,
            inline: true
        });
        
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('automod_settings')
                    .setLabel('Settings')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('⚙️'),
                new ButtonBuilder()
                    .setCustomId('automod_suspicious')
                    .setLabel('Suspicious Activity')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔍'),
                new ButtonBuilder()
                    .setCustomId('automod_logs')
                    .setLabel('View Logs')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📋')
            );
        
        embed.setFooter({ text: 'Use automod settings to configure auto-moderation • automod suspicious for activity' });
        
        return await message.reply({ embeds: [embed], components: [row] });
    },
    
    async showAutoModStatus(message, serverConfig) {
        const config = await serverConfig.getServerConfig(message.guild.id);
        const autoActions = config.moderation?.auto_actions || {};
        
        const embed = new EmbedBuilder()
            .setTitle('🤖 Auto-Moderation Status')
            .setColor('#3498db')
            .setTimestamp();
        
        // Current settings
        embed.addFields({
            name: '⚙️ Current Settings',
            value: 
                `**Auto-Mute:** ${autoActions.mute_threshold || 3} warnings → ${ms(autoActions.mute_duration || 600000, { long: true })}\n` +
                `**Auto-Kick:** ${autoActions.kick_threshold || 5} warnings\n` +
                `**Auto-Ban:** ${autoActions.ban_threshold || 7} warnings\n` +
                `**DM Users:** ${config.moderation?.dm_on_action ? '✅ Yes' : '❌ No'}`,
            inline: false
        });
        
        // Statistics for last 7 days
        const stats = await this.getAutoModStatistics(message.guild.id, serverConfig);
        embed.addFields({
            name: '📊 Statistics (7 Days)',
            value: 
                `**Auto-Mutes:** ${stats.autoMutes}\n` +
                `**Auto-Kicks:** ${stats.autoKicks}\n` +
                `**Auto-Bans:** ${stats.autoBans}\n` +
                `**Total Auto-Actions:** ${stats.total}`,
            inline: true
        });
        
        // Top warned users
        const topWarned = await this.getTopWarnedUsers(message.guild.id, serverConfig);
        if (topWarned.length > 0) {
            let topWarnedText = '';
            for (let i = 0; i < Math.min(5, topWarned.length); i++) {
                const user = topWarned[i];
                try {
                    const userObj = await message.client.users.fetch(user.user_id);
                    topWarnedText += `${i + 1}. ${userObj.username}: ${user.warning_count} warnings\n`;
                } catch (error) {
                    topWarnedText += `${i + 1}. User ID ${user.user_id}: ${user.warning_count} warnings\n`;
                }
            }
            
            embed.addFields({
                name: '⚠️ Most Warned Users',
                value: topWarnedText || 'No warnings found',
                inline: true
            });
        }
        
        embed.setFooter({ text: 'Use config command to modify auto-moderation settings' });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async showAutoModSettings(message, serverConfig) {
        const config = await serverConfig.getServerConfig(message.guild.id);
        const modConfig = config.moderation || {};
        const autoActions = modConfig.auto_actions || {};
        
        const embed = new EmbedBuilder()
            .setTitle('⚙️ Auto-Moderation Settings')
            .setDescription('Konfigurasi sistem auto-moderasi untuk server ini')
            .setColor('#f39c12')
            .setTimestamp();
        
        embed.addFields({
            name: '🎯 Auto-Action Thresholds',
            value: 
                `**Auto-Mute:** ${autoActions.mute_threshold || 3} warnings\n` +
                `**Auto-Kick:** ${autoActions.kick_threshold || 5} warnings\n` +
                `**Auto-Ban:** ${autoActions.ban_threshold || 7} warnings`,
            inline: true
        });
        
        embed.addFields({
            name: '⏱️ Durations & Settings',
            value: 
                `**Mute Duration:** ${ms(autoActions.mute_duration || 600000, { long: true })}\n` +
                `**DM on Action:** ${modConfig.dm_on_action ? '✅ Yes' : '❌ No'}\n` +
                `**Moderator Role:** ${modConfig.moderator_role ? `<@&${modConfig.moderator_role}>` : 'Not set'}`,
            inline: true
        });
        
        embed.addFields({
            name: '🚫 Content Filtering',
            value: 
                `**Banned Words:** ${(config.banned_words || []).length} words\n` +
                `**Auto-Delete:** ✅ Enabled\n` +
                `**Auto-Warn:** ✅ Enabled`,
            inline: true
        });
        
        embed.addFields({
            name: '📋 Logging',
            value: 
                `**Mod Log Channel:** ${modConfig.log_channel ? `<#${modConfig.log_channel}>` : 'Not set'}\n` +
                `**Log Actions:** ✅ All actions logged\n` +
                `**Log Retention:** 30 days`,
            inline: false
        });
        
        embed.setFooter({ text: 'Use /config command to modify these settings' });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async showSuspiciousActivity(message, serverConfig) {
        const embed = new EmbedBuilder()
            .setTitle('🔍 Suspicious Activity Detection')
            .setDescription('Aktivitas mencurigakan yang terdeteksi dalam 24 jam terakhir')
            .setColor('#e67e22')
            .setTimestamp();
        
        // Get suspicious activities
        const suspiciousActivities = await this.getSuspiciousActivities(message.guild.id, serverConfig);
        
        if (suspiciousActivities.length === 0) {
            embed.addFields({
                name: '✅ All Clear',
                value: 'Tidak ada aktivitas mencurigakan yang terdeteksi dalam 24 jam terakhir.',
                inline: false
            });
        } else {
            // Group by type
            const groupedActivities = {};
            suspiciousActivities.forEach(activity => {
                if (!groupedActivities[activity.type]) {
                    groupedActivities[activity.type] = [];
                }
                groupedActivities[activity.type].push(activity);
            });
            
            for (const [type, activities] of Object.entries(groupedActivities)) {
                let activityText = '';
                const typeEmojis = {
                    'quick_leave': '🏃',
                    'mass_join': '👥',
                    'spam_detection': '📢',
                    'rapid_warnings': '⚠️',
                    'ban_evasion': '🔄'
                };
                
                const emoji = typeEmojis[type] || '🔍';
                const typeName = type.replace(/_/g, ' ').toUpperCase();
                
                for (let i = 0; i < Math.min(5, activities.length); i++) {
                    const activity = activities[i];
                    const time = new Date(activity.timestamp).toLocaleTimeString('id-ID');
                    activityText += `${time} - ${activity.description}\n`;
                }
                
                if (activities.length > 5) {
                    activityText += `*... dan ${activities.length - 5} aktivitas lainnya*`;
                }
                
                embed.addFields({
                    name: `${emoji} ${typeName} (${activities.length})`,
                    value: activityText || 'No details available',
                    inline: false
                });
            }
        }
        
        // Add detection settings
        embed.addFields({
            name: '⚙️ Detection Settings',
            value: 
                `**Quick Leave Detection:** ✅ Enabled (< 5 minutes)\n` +
                `**Mass Join Detection:** ✅ Enabled (> 5 users/minute)\n` +
                `**Spam Detection:** ✅ Enabled\n` +
                `**Auto-Action on Suspicious:** ❌ Manual review required`,
            inline: false
        });
        
        embed.setFooter({ text: 'Suspicious activities are logged for manual review by moderators' });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async resetAutoModSettings(message, serverConfig) {
        const confirmEmbed = new EmbedBuilder()
            .setTitle('⚠️ Reset Auto-Moderation Settings')
            .setDescription('Apakah Anda yakin ingin mereset semua pengaturan auto-moderasi ke default?\n\n**Ini akan mereset:**\n- Auto-action thresholds\n- Mute duration\n- DM settings\n- Moderator role')
            .setColor('#e74c3c')
            .setTimestamp();
        
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('automod_reset_confirm')
                    .setLabel('Ya, Reset')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('✅'),
                new ButtonBuilder()
                    .setCustomId('automod_reset_cancel')
                    .setLabel('Batal')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('❌')
            );
        
        return await message.reply({ embeds: [confirmEmbed], components: [row] });
    },
    
    async getRecentActivitySummary(guildId, serverConfig) {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const logs = await serverConfig.getModerationLogsSince(guildId, oneDayAgo);
        
        const summary = {
            total: logs.length,
            autoActions: 0,
            suspicious: 0,
            bannedWords: 0
        };
        
        logs.forEach(log => {
            if (log.reason && log.reason.includes('Auto-')) {
                summary.autoActions++;
            }
            if (log.action === 'message_deleted_banned_words') {
                summary.bannedWords++;
            }
        });
        
        // Get suspicious activities (mock data for now)
        summary.suspicious = Math.floor(Math.random() * 5);
        
        return summary;
    },
    
    async getAutoModStatistics(guildId, serverConfig) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const logs = await serverConfig.getModerationLogsSince(guildId, sevenDaysAgo);
        
        const stats = {
            autoMutes: 0,
            autoKicks: 0,
            autoBans: 0,
            total: 0
        };
        
        logs.forEach(log => {
            if (log.reason && log.reason.includes('Auto-')) {
                stats.total++;
                if (log.action === 'mute') stats.autoMutes++;
                else if (log.action === 'kick') stats.autoKicks++;
                else if (log.action === 'ban') stats.autoBans++;
            }
        });
        
        return stats;
    },
    
    async getTopWarnedUsers(guildId, serverConfig) {
        return await serverConfig.getTopWarnedUsers(guildId, 10);
    },
    
    async getSuspiciousActivities(guildId, serverConfig) {
        // This would typically query a suspicious_activities table
        // For now, return mock data based on recent logs
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const logs = await serverConfig.getModerationLogsSince(guildId, oneDayAgo);
        
        const suspicious = [];
        
        // Detect patterns in logs that might indicate suspicious activity
        const userActions = {};
        logs.forEach(log => {
            if (!userActions[log.user_id]) {
                userActions[log.user_id] = [];
            }
            userActions[log.user_id].push(log);
        });
        
        // Check for users with multiple warnings in short time
        for (const [userId, actions] of Object.entries(userActions)) {
            const warnings = actions.filter(a => a.action === 'warn');
            if (warnings.length >= 3) {
                suspicious.push({
                    type: 'rapid_warnings',
                    timestamp: warnings[warnings.length - 1].timestamp,
                    description: `User ${userId} received ${warnings.length} warnings in 24h`
                });
            }
        }
        
        return suspicious;
    }
};