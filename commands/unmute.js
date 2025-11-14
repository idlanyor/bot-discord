const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'unmute',
        description: 'Unmute member di server (remove timeout)',
        usage: 'unmute <@user|user_id> [alasan]',
        aliases: ['untimeout'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk unmute member!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Bot tidak memiliki permission untuk unmute member!');
            }
            
            // Check arguments
            if (args.length < 1) {
                return message.reply('❌ Penggunaan: `unmute <@user|user_id> [alasan]`\n\nContoh:\n• `unmute @user` - Unmute dengan alasan default\n• `unmute @user sudah tobat` - Unmute dengan alasan');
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
                return message.reply('❌ Anda tidak bisa unmute diri sendiri!');
            }
            
            // Check if target is bot
            if (targetUser.user.bot) {
                return message.reply('❌ Bot tidak perlu di-unmute!');
            }
            
            // Check if user is actually muted
            if (!targetUser.communicationDisabledUntil || targetUser.communicationDisabledUntil <= new Date()) {
                return message.reply('❌ User tidak sedang di-mute!');
            }
            
            // Check role hierarchy
            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ Anda tidak bisa unmute member dengan role yang sama atau lebih tinggi!');
            }
            
            // Check if bot can unmute the target
            if (targetUser.roles.highest.position >= message.guild.members.me.roles.highest.position) {
                return message.reply('❌ Bot tidak bisa unmute member dengan role yang sama atau lebih tinggi!');
            }
            
            const reason = args.slice(1).join(' ') || 'Tidak ada alasan yang diberikan';
            const originalMuteEnd = Math.floor(targetUser.communicationDisabledUntil.getTime() / 1000);
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Unmute')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Mute Berakhir:** <t:${originalMuteEnd}:F>\n` +
                    `**Alasan Unmute:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin unmute user ini?**'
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
                    .setTitle('❌ Unmute Dibatalkan')
                    .setDescription('Proses unmute telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Send DM to target user before unmuting
            try {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`🔊 Anda telah di-unmute di ${message.guild.name}`)
                    .setDescription(
                        `**Moderator:** ${message.author.tag}\n` +
                        `**Alasan:** ${reason}\n` +
                        `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                        'Anda sekarang dapat mengirim pesan dan berpartisipasi kembali di server!'
                    )
                    .setColor('#2ecc71')
                    .setThumbnail(message.guild.iconURL())
                    .setFooter({ text: message.guild.name })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                logger.warn(`Could not send DM to ${targetUser.user.tag}:`, error.message);
            }
            
            // Perform the unmute (remove timeout)
            await targetUser.timeout(null, `${reason} | Moderator: ${message.author.tag}`);
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ User Berhasil Di-unmute')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Mute Asli Berakhir:** <t:${originalMuteEnd}:F>\n` +
                    `**Alasan Unmute:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setColor('#2ecc71')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ text: 'User sekarang dapat berpartisipasi kembali di server' })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            const serverConfig = new ServerConfig();
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'unmute',
                target_user_id: targetUser.id,
                target_username: targetUser.user.username,
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    message_id: message.id,
                    original_mute_end: new Date(originalMuteEnd * 1000).toISOString(),
                    unmuted_at: new Date().toISOString(),
                    target_roles: targetUser.roles.cache.map(role => role.name).join(', ')
                }
            });
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🔊 Member Unmuted')
                        .setDescription(
                            `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Mute Asli Berakhir:** <t:${originalMuteEnd}:F>\n` +
                            `**Alasan Unmute:** ${reason}`
                        )
                        .setColor('#2ecc71')
                        .setThumbnail(targetUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            logger.info(`${message.author.tag} unmuted ${targetUser.user.tag} in ${message.guild.name}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in unmute command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat melakukan unmute. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};