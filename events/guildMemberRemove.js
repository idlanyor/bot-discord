const { EmbedBuilder } = require('discord.js');
const WelcomeLeaveGenerator = require('../utils/WelcomeLeaveGenerator');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member) {
        try {
            const guild = member.guild;
            const user = member.user;
            
            // Skip if user is a bot
            if (user.bot) return;
            
            logger.info(`Member left: ${user.username} from guild ${guild.name}`);
            
            // Get server configuration
            const serverConfig = new ServerConfig();
            const config = await serverConfig.getServerSettings(guild.id);
            
            // Check if leave messages are enabled
            if (!config.leave_enabled) {
                logger.debug(`Leave messages disabled for guild ${guild.name}`);
                return;
            }
            
            // Get leave channel (use welcome channel if leave channel not set)
            const leaveChannelId = config.leave_channel_id || config.welcome_channel_id;
            const leaveChannel = guild.channels.cache.get(leaveChannelId);
            
            if (!leaveChannel) {
                logger.warn(`Leave channel not found for guild ${guild.name}`);
                return;
            }
            
            // Check if bot has permission to send messages
            if (!leaveChannel.permissionsFor(guild.members.me).has(['SendMessages', 'AttachFiles'])) {
                logger.warn(`No permission to send leave message in ${leaveChannel.name}`);
                return;
            }
            
            // Calculate membership duration
            const joinedAt = member.joinedAt;
            let membershipDuration = 'Tidak diketahui';
            let membershipDays = 0;
            
            if (joinedAt) {
                const duration = Date.now() - joinedAt.getTime();
                membershipDays = Math.floor(duration / (1000 * 60 * 60 * 24));
                const hours = Math.floor((duration % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
                
                if (membershipDays > 0) {
                    membershipDuration = `${membershipDays} hari${hours > 0 ? ` ${hours} jam` : ''}`;
                } else if (hours > 0) {
                    membershipDuration = `${hours} jam${minutes > 0 ? ` ${minutes} menit` : ''}`;
                } else if (minutes > 0) {
                    membershipDuration = `${minutes} menit`;
                } else {
                    membershipDuration = 'Kurang dari 1 menit';
                }
            }
            
            // Generate leave card
            const generator = new WelcomeLeaveGenerator();
            
            const cardOptions = {
                user: user,
                guild: guild,
                message: config.leave_message || `Selamat tinggal ${user.displayName}! Terima kasih telah bergabung. 👋`,
                color: config.leave_color || '#ff6b6b',
                joinedAt: joinedAt,
                background: config.leave_background || null
            };
            
            const leaveCard = await generator.generateLeaveCard(cardOptions);
            
            // Create leave embed
            const leaveEmbed = new EmbedBuilder()
                .setTitle('👋 Member Keluar')
                .setDescription(
                    `**${user.displayName}** telah meninggalkan server.\n\n` +
                    `👤 **Username:** ${user.username}\n` +
                    `🆔 **User ID:** ${user.id}\n` +
                    `📅 **Bergabung:** ${joinedAt ? `<t:${Math.floor(joinedAt.getTime() / 1000)}:R>` : 'Tidak diketahui'}\n` +
                    `⏱️ **Durasi keanggotaan:** ${membershipDuration}\n` +
                    `👥 **Sisa member:** ${guild.memberCount}`
                )
                .setColor(config.leave_color || '#ff6b6b')
                .setThumbnail(user.displayAvatarURL({ size: 256 }))
                .setFooter({ 
                    text: `${guild.name} • ${new Date().toLocaleDateString('id-ID')}`, 
                    iconURL: guild.iconURL() 
                })
                .setTimestamp();
            
            // Add additional info based on membership duration
            if (membershipDays < 1) {
                leaveEmbed.addFields({
                    name: '⚠️ Perhatian',
                    value: 'Member ini keluar dalam waktu kurang dari 24 jam setelah bergabung.',
                    inline: false
                });
            } else if (membershipDays > 365) {
                leaveEmbed.addFields({
                    name: '🏆 Veteran',
                    value: 'Member ini telah bergabung lebih dari 1 tahun. Terima kasih atas kontribusinya!',
                    inline: false
                });
            }
            
            // Send leave message
            const messageOptions = {
                embeds: [leaveEmbed],
                files: [leaveCard]
            };
            
            await leaveChannel.send(messageOptions);
            
            // Log the leave event
            await serverConfig.addModerationLog(guild.id, {
                type: 'member_leave',
                target_user_id: user.id,
                target_username: user.username,
                moderator_user_id: null,
                moderator_username: 'System',
                reason: 'Member left server',
                details: {
                    member_count: guild.memberCount,
                    membership_duration: membershipDuration,
                    membership_days: membershipDays,
                    joined_at: joinedAt ? joinedAt.toISOString() : null,
                    leave_sent: true
                }
            });
            
            // Check for suspicious activity (quick leave)
            if (membershipDays < 1) {
                await serverConfig.addModerationLog(guild.id, {
                    type: 'suspicious_activity',
                    target_user_id: user.id,
                    target_username: user.username,
                    moderator_user_id: null,
                    moderator_username: 'System',
                    reason: 'Quick leave detected',
                    details: {
                        activity_type: 'quick_leave',
                        membership_duration: membershipDuration,
                        risk_level: 'low'
                    }
                });
                
                logger.warn(`Quick leave detected: ${user.username} left after ${membershipDuration}`);
            }
            
            logger.info(`Leave message sent for ${user.username} from ${guild.name}`);
            
        } catch (error) {
            logger.error('Error in guildMemberRemove event:', error);
        }
    }
};