const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'warnings',
        description: 'Lihat dan kelola warnings pengguna',
        usage: 'warnings [user] [action]',
        aliases: ['warns', 'infractions'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Anda harus memiliki permission Moderate Members untuk menggunakan command ini!');
            }
            
            const serverConfig = new ServerConfig();
            
            // If no arguments, show user's own warnings or help
            if (args.length === 0) {
                return await this.showUserWarnings(message, message.author.id, serverConfig);
            }
            
            // Parse user mention or ID
            let userId = args[0].replace(/[<@!>]/g, '');
            let targetUser;
            
            try {
                targetUser = await message.client.users.fetch(userId);
            } catch (error) {
                return message.reply('❌ User tidak ditemukan!');
            }
            
            // If only user provided, show their warnings
            if (args.length === 1) {
                return await this.showUserWarnings(message, targetUser.id, serverConfig, targetUser);
            }
            
            const action = args[1].toLowerCase();
            
            switch (action) {
                case 'clear':
                case 'remove':
                case 'delete':
                    return await this.clearWarnings(message, targetUser, serverConfig);
                    
                case 'list':
                case 'show':
                    return await this.showUserWarnings(message, targetUser.id, serverConfig, targetUser);
                    
                case 'count':
                    return await this.showWarningCount(message, targetUser, serverConfig);
                    
                default:
                    return await this.showUserWarnings(message, targetUser.id, serverConfig, targetUser);
            }
            
        } catch (error) {
            logger.error('Error in warnings command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat mengakses warnings. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    },
    
    async showUserWarnings(message, userId, serverConfig, targetUser = null) {
        const warnings = await serverConfig.getUserWarnings(message.guild.id, userId);
        
        if (!targetUser) {
            try {
                targetUser = await message.client.users.fetch(userId);
            } catch (error) {
                targetUser = { username: 'Unknown User', displayAvatarURL: () => null };
            }
        }
        
        const embed = new EmbedBuilder()
            .setTitle(`⚠️ Warnings - ${targetUser.username}`)
            .setColor('#f39c12')
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        if (warnings.length === 0) {
            embed.setDescription('✅ User ini tidak memiliki warnings.');
            return await message.reply({ embeds: [embed] });
        }
        
        embed.setDescription(`**Total Warnings:** ${warnings.length}\n\n`);
        
        // Group warnings by date for better organization
        const warningsByDate = {};
        warnings.forEach(warning => {
            const date = new Date(warning.created_at).toDateString();
            if (!warningsByDate[date]) {
                warningsByDate[date] = [];
            }
            warningsByDate[date].push(warning);
        });
        
        let fieldCount = 0;
        const maxFields = 10; // Discord embed limit is 25, but we want to keep it readable
        
        for (const [date, dateWarnings] of Object.entries(warningsByDate)) {
            if (fieldCount >= maxFields) {
                embed.addFields({
                    name: '📋 Info',
                    value: `... dan ${warnings.length - (fieldCount * 3)} warnings lainnya.\nGunakan \`warnings ${targetUser.username} list\` untuk melihat semua.`,
                    inline: false
                });
                break;
            }
            
            let warningText = '';
            for (let i = 0; i < Math.min(3, dateWarnings.length); i++) {
                const warning = dateWarnings[i];
                const time = new Date(warning.created_at).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit'
                });
                
                let moderator = 'Unknown';
                try {
                    const modUser = await message.client.users.fetch(warning.moderator_id);
                    moderator = modUser.username;
                } catch (error) {
                    // Keep default 'Unknown'
                }
                
                warningText += `**${time}** - ${warning.reason}\n*Moderator: ${moderator}*\n\n`;
            }
            
            if (dateWarnings.length > 3) {
                warningText += `*... dan ${dateWarnings.length - 3} warnings lainnya pada hari ini*`;
            }
            
            embed.addFields({
                name: `📅 ${date}`,
                value: warningText || 'No warnings',
                inline: false
            });
            
            fieldCount++;
        }
        
        // Add footer with additional info
        const modSettings = await serverConfig.getModerationSettings(message.guild.id);
        let footerText = `Server: ${message.guild.name}`;
        
        if (modSettings.auto_mute_warnings || modSettings.auto_kick_warnings || modSettings.auto_ban_warnings) {
            footerText += ' • Auto-actions: ';
            const actions = [];
            if (modSettings.auto_mute_warnings) actions.push(`Mute@${modSettings.auto_mute_warnings}`);
            if (modSettings.auto_kick_warnings) actions.push(`Kick@${modSettings.auto_kick_warnings}`);
            if (modSettings.auto_ban_warnings) actions.push(`Ban@${modSettings.auto_ban_warnings}`);
            footerText += actions.join(', ');
        }
        
        embed.setFooter({ text: footerText });
        
        return await message.reply({ embeds: [embed] });
    },
    
    async showWarningCount(message, targetUser, serverConfig) {
        const warnings = await serverConfig.getUserWarnings(message.guild.id, targetUser.id);
        const modSettings = await serverConfig.getModerationSettings(message.guild.id);
        
        const embed = new EmbedBuilder()
            .setTitle(`📊 Warning Count - ${targetUser.username}`)
            .setColor('#3498db')
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        let description = `**Total Warnings:** ${warnings.length}\n\n`;
        
        // Show auto-action thresholds
        if (modSettings.auto_mute_warnings || modSettings.auto_kick_warnings || modSettings.auto_ban_warnings) {
            description += '**Auto-Action Thresholds:**\n';
            
            if (modSettings.auto_mute_warnings) {
                const status = warnings.length >= modSettings.auto_mute_warnings ? '🔴 REACHED' : '🟡 Pending';
                description += `• Mute: ${warnings.length}/${modSettings.auto_mute_warnings} ${status}\n`;
            }
            
            if (modSettings.auto_kick_warnings) {
                const status = warnings.length >= modSettings.auto_kick_warnings ? '🔴 REACHED' : '🟡 Pending';
                description += `• Kick: ${warnings.length}/${modSettings.auto_kick_warnings} ${status}\n`;
            }
            
            if (modSettings.auto_ban_warnings) {
                const status = warnings.length >= modSettings.auto_ban_warnings ? '🔴 REACHED' : '🟡 Pending';
                description += `• Ban: ${warnings.length}/${modSettings.auto_ban_warnings} ${status}\n`;
            }
        } else {
            description += '*No auto-actions configured*';
        }
        
        embed.setDescription(description);
        
        // Recent warnings summary
        if (warnings.length > 0) {
            const recentWarnings = warnings.slice(-3).reverse();
            let recentText = '';
            
            for (const warning of recentWarnings) {
                const date = new Date(warning.created_at).toLocaleDateString('id-ID');
                recentText += `• ${warning.reason} *(${date})*\n`;
            }
            
            embed.addFields({
                name: '📋 Recent Warnings',
                value: recentText || 'No recent warnings',
                inline: false
            });
        }
        
        return await message.reply({ embeds: [embed] });
    },
    
    async clearWarnings(message, targetUser, serverConfig) {
        // Additional permission check for clearing warnings
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply('❌ Anda harus memiliki permission Administrator untuk menghapus warnings!');
        }
        
        const warnings = await serverConfig.getUserWarnings(message.guild.id, targetUser.id);
        
        if (warnings.length === 0) {
            return message.reply('❌ User ini tidak memiliki warnings untuk dihapus.');
        }
        
        // Confirmation embed
        const confirmEmbed = new EmbedBuilder()
            .setTitle('⚠️ Konfirmasi Hapus Warnings')
            .setDescription(
                `Apakah Anda yakin ingin menghapus **${warnings.length} warnings** dari ${targetUser}?\n\n` +
                '**Peringatan:** Tindakan ini tidak dapat dibatalkan!'
            )
            .setColor('#e74c3c')
            .setTimestamp();
        
        const confirmMessage = await message.reply({ 
            embeds: [confirmEmbed],
            content: 'Ketik `yes` untuk konfirmasi atau `no` untuk membatalkan (30 detik):'
        });
        
        try {
            const filter = (response) => {
                return response.author.id === message.author.id && 
                       ['yes', 'no', 'y', 'n'].includes(response.content.toLowerCase());
            };
            
            const collected = await message.channel.awaitMessages({
                filter,
                max: 1,
                time: 30000,
                errors: ['time']
            });
            
            const response = collected.first().content.toLowerCase();
            
            if (['yes', 'y'].includes(response)) {
                // Clear warnings from database
                await serverConfig.clearUserWarnings(message.guild.id, targetUser.id);
                
                // Log the action
                await serverConfig.addModerationLog({
                    guild_id: message.guild.id,
                    user_id: targetUser.id,
                    moderator_id: message.author.id,
                    action: 'warnings_cleared',
                    reason: `Cleared ${warnings.length} warnings`,
                    timestamp: new Date()
                });
                
                const successEmbed = new EmbedBuilder()
                    .setTitle('✅ Warnings Dihapus')
                    .setDescription(`Berhasil menghapus **${warnings.length} warnings** dari ${targetUser}.`)
                    .setColor('#2ecc71')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [successEmbed], content: null });
                
                // Send to modlog if configured
                const serverSettings = await serverConfig.getServerSettings(message.guild.id);
                if (serverSettings.modlog_channel_id) {
                    const modlogChannel = message.guild.channels.cache.get(serverSettings.modlog_channel_id);
                    if (modlogChannel) {
                        const logEmbed = new EmbedBuilder()
                            .setTitle('🗑️ Warnings Cleared')
                            .addFields(
                                { name: 'User', value: `${targetUser} (${targetUser.id})`, inline: true },
                                { name: 'Moderator', value: `${message.author} (${message.author.id})`, inline: true },
                                { name: 'Warnings Cleared', value: warnings.length.toString(), inline: true }
                            )
                            .setColor('#34495e')
                            .setTimestamp();
                        
                        await modlogChannel.send({ embeds: [logEmbed] }).catch(() => {});
                    }
                }
                
            } else {
                const cancelEmbed = new EmbedBuilder()
                    .setTitle('❌ Dibatalkan')
                    .setDescription('Penghapusan warnings dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed], content: null });
            }
            
        } catch (error) {
            const timeoutEmbed = new EmbedBuilder()
                .setTitle('⏰ Timeout')
                .setDescription('Konfirmasi timeout. Penghapusan warnings dibatalkan.')
                .setColor('#95a5a6')
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [timeoutEmbed], content: null }).catch(() => {});
        }
    }
};