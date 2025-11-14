const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'ban',
        description: 'Ban member dari server',
        usage: 'ban <@user|user_id> [durasi] [alasan]',
        aliases: ['banned'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk ban member!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Bot tidak memiliki permission untuk ban member!');
            }
            
            // Check arguments
            if (args.length < 1) {
                return message.reply('❌ Penggunaan: `ban <@user|user_id> [durasi] [alasan]`\n\nContoh:\n• `ban @user spam` - Ban permanent\n• `ban @user 7d spam` - Ban selama 7 hari');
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
            
            // If not found as member, try to get as user (for banning non-members)
            let targetUserId = null;
            if (!targetUser) {
                try {
                    const userId = userMention.startsWith('<@') ? userMention.slice(2, -1).replace('!', '') : userMention;
                    const user = await message.client.users.fetch(userId);
                    targetUserId = user.id;
                    targetUser = { user, id: user.id }; // Create a mock member object
                } catch {
                    return message.reply('❌ User tidak ditemukan!');
                }
            }
            
            // Check if target is the command user
            if (targetUser.id === message.author.id) {
                return message.reply('❌ Anda tidak bisa ban diri sendiri!');
            }
            
            // Check if target is bot
            if (targetUser.user.bot && targetUser.id === message.client.user.id) {
                return message.reply('❌ Bot tidak bisa ban dirinya sendiri!');
            }
            
            // Check role hierarchy (only if target is a member)
            if (targetUser.roles && targetUser.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ Anda tidak bisa ban member dengan role yang sama atau lebih tinggi!');
            }
            
            // Check if bot can ban the target (only if target is a member)
            if (targetUser.roles && targetUser.roles.highest.position >= message.guild.members.me.roles.highest.position) {
                return message.reply('❌ Bot tidak bisa ban member dengan role yang sama atau lebih tinggi!');
            }
            
            // Parse duration and reason
            let duration = null;
            let reason = 'Tidak ada alasan yang diberikan';
            
            if (args.length > 1) {
                // Check if second argument is a duration
                const durationArg = args[1];
                const parsedDuration = ms(durationArg);
                
                if (parsedDuration && parsedDuration > 0) {
                    duration = parsedDuration;
                    reason = args.slice(2).join(' ') || reason;
                } else {
                    reason = args.slice(1).join(' ');
                }
            }
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Ban')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Durasi:** ${duration ? ms(duration, { long: true }) : 'Permanent'}\n` +
                    `**Alasan:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin ban user ini?**'
                )
                .setColor('#dc143c')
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
                    .setTitle('❌ Ban Dibatalkan')
                    .setDescription('Proses ban telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Send DM to target user before banning (only if they're a member)
            if (targetUser.roles) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setTitle(`🔨 Anda telah di-ban dari ${message.guild.name}`)
                        .setDescription(
                            `**Moderator:** ${message.author.tag}\n` +
                            `**Durasi:** ${duration ? ms(duration, { long: true }) : 'Permanent'}\n` +
                            `**Alasan:** ${reason}\n` +
                            `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                            (duration ? 
                                `Ban ini akan berakhir pada <t:${Math.floor((Date.now() + duration) / 1000)}:F>` :
                                'Ban ini bersifat permanent. Hubungi moderator untuk appeal.')
                        )
                        .setColor('#dc143c')
                        .setThumbnail(message.guild.iconURL())
                        .setFooter({ text: message.guild.name })
                        .setTimestamp();
                    
                    await targetUser.send({ embeds: [dmEmbed] });
                } catch (error) {
                    logger.warn(`Could not send DM to ${targetUser.user.tag}:`, error.message);
                }
            }
            
            // Perform the ban
            await message.guild.members.ban(targetUserId || targetUser.id, {
                reason: `${reason} | Moderator: ${message.author.tag}`,
                deleteMessageDays: 1 // Delete messages from the last day
            });
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ User Berhasil Di-ban')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Durasi:** ${duration ? ms(duration, { long: true }) : 'Permanent'}\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setColor('#e74c3c')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ 
                    text: duration ? 
                        `Ban akan berakhir pada ${new Date(Date.now() + duration).toLocaleString('id-ID')}` :
                        'Ban permanent - hubungi moderator untuk appeal'
                })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'ban',
                target_user_id: targetUser.id,
                target_username: targetUser.user.username,
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    message_id: message.id,
                    duration: duration,
                    expires_at: duration ? new Date(Date.now() + duration).toISOString() : null,
                    target_roles: targetUser.roles ? targetUser.roles.cache.map(role => role.name).join(', ') : 'N/A',
                    target_joined_at: targetUser.joinedAt?.toISOString() || null
                }
            });
            
            // Schedule unban if temporary
            if (duration) {
                setTimeout(async () => {
                    try {
                        await message.guild.members.unban(targetUser.id, 'Temporary ban expired');
                        
                        // Log the automatic unban
                        await serverConfig.addModerationLog(message.guild.id, {
                            type: 'unban',
                            target_user_id: targetUser.id,
                            target_username: targetUser.user.username,
                            moderator_user_id: message.client.user.id,
                            moderator_username: 'System',
                            reason: 'Temporary ban expired',
                            details: {
                                original_ban_reason: reason,
                                original_moderator: message.author.username,
                                ban_duration: ms(duration, { long: true })
                            }
                        });
                        
                        logger.info(`Automatically unbanned ${targetUser.user.tag} from ${message.guild.name} (temporary ban expired)`);
                        
                        // Send notification to modlog if configured
                        const config = await serverConfig.getServerSettings(message.guild.id);
                        if (config.modlog_channel_id) {
                            const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                            if (modlogChannel) {
                                const unbanEmbed = new EmbedBuilder()
                                    .setTitle('🔓 Automatic Unban')
                                    .setDescription(
                                        `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                                        `**Original Moderator:** ${message.author.tag}\n` +
                                        `**Ban Duration:** ${ms(duration, { long: true })}\n` +
                                        `**Original Reason:** ${reason}`
                                    )
                                    .setColor('#2ecc71')
                                    .setTimestamp();
                                
                                await modlogChannel.send({ embeds: [unbanEmbed] }).catch(() => {});
                            }
                        }
                        
                    } catch (error) {
                        logger.error(`Failed to automatically unban ${targetUser.user.tag}:`, error);
                    }
                }, duration);
            }
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🔨 Member Banned')
                        .setDescription(
                            `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Durasi:** ${duration ? ms(duration, { long: true }) : 'Permanent'}\n` +
                            `**Alasan:** ${reason}`
                        )
                        .setColor('#dc143c')
                        .setThumbnail(targetUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            logger.info(`${message.author.tag} banned ${targetUser.user.tag} from ${message.guild.name}. Duration: ${duration ? ms(duration, { long: true }) : 'Permanent'}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in ban command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat melakukan ban. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};