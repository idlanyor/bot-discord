const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'warn',
        description: 'Berikan peringatan kepada member',
        usage: 'warn <@user|user_id> <alasan>',
        aliases: ['warning'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk memberikan peringatan!');
            }
            
            // Check arguments
            if (args.length < 2) {
                return message.reply('❌ Penggunaan: `warn <@user|user_id> <alasan>`\n\nContoh:\n• `warn @user spam di chat` - Berikan peringatan untuk spam\n• `warn @user toxic behavior` - Berikan peringatan untuk perilaku toxic');
            }
            
            // Get target user
            let targetUser;
            const userMention = args[0];
            
            // Try to get user from mention or ID
            if (userMention.startsWith('<@') && userMention.endsWith('>')) {
                const userId = userMention.slice(2, -1).replace('!', '');
                targetUser = await message.guild.members.fetch(userId).catch(() => null);
            } else {
                targetUser = await message.guild.members.fetch(userMention).catch(() => null);
            }
            
            if (!targetUser) {
                return message.reply('❌ User tidak ditemukan!');
            }
            
            // Check if target is the command user
            if (targetUser.id === message.author.id) {
                return message.reply('❌ Anda tidak bisa memberikan peringatan kepada diri sendiri!');
            }
            
            // Check if target is bot
            if (targetUser.user.bot) {
                return message.reply('❌ Tidak bisa memberikan peringatan kepada bot!');
            }
            
            // Check role hierarchy
            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ Anda tidak bisa memberikan peringatan kepada member dengan role yang sama atau lebih tinggi!');
            }
            
            const reason = args.slice(1).join(' ');
            
            // Get current warnings count
            // Around line 60, after instantiation
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            const currentWarnings = await serverConfig.getUserWarnings(message.guild.id, targetUser.id);
            const newWarningCount = currentWarnings.length + 1;
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Peringatan')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Peringatan ke-:** ${newWarningCount}\n\n` +
                    '**Apakah Anda yakin ingin memberikan peringatan?**'
                )
                .setColor('#f39c12')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ text: 'Ketik "ya" untuk konfirmasi atau "tidak" untuk membatalkan' })
                .setTimestamp();
            
            const confirmMessage = await message.reply({ embeds: [confirmEmbed] });
            
            // Wait for confirmation
            const filter = (m) => m.author.id === message.author.id && ['ya', 'tidak', 'yes', 'no'].includes(m.content.toLowerCase());
            const collected = await message.channel.awaitMessages({ 
                filter, 
                max: 1, 
                time: 30000, 
                errors: ['time'] 
            }).catch(() => null);
            
            if (!collected || !['ya', 'yes'].includes(collected.first().content.toLowerCase())) {
                const cancelEmbed = new EmbedBuilder()
                    .setTitle('❌ Peringatan Dibatalkan')
                    .setDescription('Proses pemberian peringatan telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Add warning to database
            await serverConfig.addUserWarning(message.guild.id, targetUser.id, {
                moderator_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                channel_id: message.channel.id,
                message_id: message.id
            });
            
            // Send DM to target user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`⚠️ Anda mendapat peringatan di ${message.guild.name}`)
                    .setDescription(
                        `**Moderator:** ${message.author.tag}\n` +
                        `**Alasan:** ${reason}\n` +
                        `**Peringatan ke-:** ${newWarningCount}\n` +
                        `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                        'Harap patuhi aturan server untuk menghindari tindakan moderasi lebih lanjut.'
                    )
                    .setColor('#f39c12')
                    .setThumbnail(message.guild.iconURL())
                    .setFooter({ text: message.guild.name })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                logger.warn(`Could not send DM to ${targetUser.user.tag}:`, error.message);
            }
            
            // Create success embed with warning actions
            let warningActions = '';
            const config = await serverConfig.getModerationSettings(message.guild.id);
            
            // Check for automatic actions based on warning count
            if (config.auto_mute_warnings && newWarningCount >= config.auto_mute_warnings) {
                warningActions += `\n🔇 **Auto-mute:** User akan di-mute karena mencapai ${config.auto_mute_warnings} peringatan`;
            }
            if (config.auto_kick_warnings && newWarningCount >= config.auto_kick_warnings) {
                warningActions += `\n👢 **Auto-kick:** User akan di-kick karena mencapai ${config.auto_kick_warnings} peringatan`;
            }
            if (config.auto_ban_warnings && newWarningCount >= config.auto_ban_warnings) {
                warningActions += `\n🔨 **Auto-ban:** User akan di-ban karena mencapai ${config.auto_ban_warnings} peringatan`;
            }
            
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Peringatan Berhasil Diberikan')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Peringatan ke-:** ${newWarningCount}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>${warningActions}`
                )
                .setColor('#f39c12')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ text: `Total peringatan: ${newWarningCount}` })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'warn',
                target_user_id: targetUser.id,
                target_username: targetUser.user.username,
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    message_id: message.id,
                    warning_count: newWarningCount,
                    target_roles: targetUser.roles.cache.map(role => role.name).join(', '),
                    target_joined_at: targetUser.joinedAt?.toISOString()
                }
            });
            
            // Send to moderation log channel if configured
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('⚠️ Member Warned')
                        .setDescription(
                            `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Alasan:** ${reason}\n` +
                            `**Peringatan ke-:** ${newWarningCount}${warningActions}`
                        )
                        .setColor('#f39c12')
                        .setThumbnail(targetUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            // Execute automatic actions if configured
            try {
                if (config.auto_ban_warnings && newWarningCount >= config.auto_ban_warnings) {
                    await message.guild.members.ban(targetUser.id, {
                        reason: `Auto-ban: Reached ${config.auto_ban_warnings} warnings | Last warning: ${reason}`,
                        deleteMessageDays: 1
                    });
                    
                    await serverConfig.addModerationLog(message.guild.id, {
                        type: 'ban',
                        target_user_id: targetUser.id,
                        target_username: targetUser.user.username,
                        moderator_user_id: message.client.user.id,
                        moderator_username: 'System',
                        reason: `Auto-ban: Reached ${config.auto_ban_warnings} warnings`,
                        details: {
                            auto_action: true,
                            trigger_warning_count: newWarningCount,
                            last_warning_reason: reason
                        }
                    });
                    
                } else if (config.auto_kick_warnings && newWarningCount >= config.auto_kick_warnings) {
                    await targetUser.kick(`Auto-kick: Reached ${config.auto_kick_warnings} warnings | Last warning: ${reason}`);
                    
                    await serverConfig.addModerationLog(message.guild.id, {
                        type: 'kick',
                        target_user_id: targetUser.id,
                        target_username: targetUser.user.username,
                        moderator_user_id: message.client.user.id,
                        moderator_username: 'System',
                        reason: `Auto-kick: Reached ${config.auto_kick_warnings} warnings`,
                        details: {
                            auto_action: true,
                            trigger_warning_count: newWarningCount,
                            last_warning_reason: reason
                        }
                    });
                    
                } else if (config.auto_mute_warnings && newWarningCount >= config.auto_mute_warnings) {
                    const muteDuration = config.auto_mute_duration || 3600000; // Default 1 hour
                    await targetUser.timeout(muteDuration, `Auto-mute: Reached ${config.auto_mute_warnings} warnings | Last warning: ${reason}`);
                    
                    await serverConfig.addModerationLog(message.guild.id, {
                        type: 'mute',
                        target_user_id: targetUser.id,
                        target_username: targetUser.user.username,
                        moderator_user_id: message.client.user.id,
                        moderator_username: 'System',
                        reason: `Auto-mute: Reached ${config.auto_mute_warnings} warnings`,
                        details: {
                            auto_action: true,
                            trigger_warning_count: newWarningCount,
                            last_warning_reason: reason,
                            duration: muteDuration
                        }
                    });
                }
            } catch (autoActionError) {
                logger.error('Error executing automatic action:', autoActionError);
            }
            
            logger.info(`${message.author.tag} warned ${targetUser.user.tag} in ${message.guild.name} (Warning #${newWarningCount}). Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in warn command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat memberikan peringatan. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};