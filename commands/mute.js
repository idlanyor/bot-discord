const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'mute',
        description: 'Mute member di server (timeout)',
        usage: 'mute <@user|user_id> <durasi> [alasan]',
        aliases: ['timeout'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk mute member!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return message.reply('❌ Bot tidak memiliki permission untuk mute member!');
            }
            
            // Check arguments
            if (args.length < 2) {
                return message.reply('❌ Penggunaan: `mute <@user|user_id> <durasi> [alasan]`\n\nContoh:\n• `mute @user 10m spam` - Mute selama 10 menit\n• `mute @user 1h toxic behavior` - Mute selama 1 jam\n• `mute @user 1d breaking rules` - Mute selama 1 hari');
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
                return message.reply('❌ Anda tidak bisa mute diri sendiri!');
            }
            
            // Check if target is bot
            if (targetUser.user.bot) {
                return message.reply('❌ Tidak bisa mute bot!');
            }
            
            // Check role hierarchy
            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ Anda tidak bisa mute member dengan role yang sama atau lebih tinggi!');
            }
            
            // Check if bot can mute the target
            if (targetUser.roles.highest.position >= message.guild.members.me.roles.highest.position) {
                return message.reply('❌ Bot tidak bisa mute member dengan role yang sama atau lebih tinggi!');
            }
            
            // Parse duration
            const durationArg = args[1];
            const duration = ms(durationArg);
            
            if (!duration || duration <= 0) {
                return message.reply('❌ Durasi tidak valid! Gunakan format seperti: `10m`, `1h`, `2d`\n\nContoh durasi:\n• `5m` - 5 menit\n• `30m` - 30 menit\n• `1h` - 1 jam\n• `6h` - 6 jam\n• `1d` - 1 hari\n• `7d` - 7 hari');
            }
            
            // Discord timeout limit is 28 days
            const maxDuration = 28 * 24 * 60 * 60 * 1000; // 28 days in milliseconds
            if (duration > maxDuration) {
                return message.reply('❌ Durasi maksimal mute adalah 28 hari!');
            }
            
            const reason = args.slice(2).join(' ') || 'Tidak ada alasan yang diberikan';
            
            // Check if user is already muted
            if (targetUser.communicationDisabledUntil && targetUser.communicationDisabledUntil > new Date()) {
                const currentMuteEnd = Math.floor(targetUser.communicationDisabledUntil.getTime() / 1000);
                return message.reply(`❌ User sudah di-mute sampai <t:${currentMuteEnd}:F>!`);
            }
            
            // Create confirmation embed
            const muteEndTime = new Date(Date.now() + duration);
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Mute')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Durasi:** ${ms(duration, { long: true })}\n` +
                    `**Berakhir:** <t:${Math.floor(muteEndTime.getTime() / 1000)}:F>\n` +
                    `**Alasan:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin mute user ini?**'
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
                    .setTitle('❌ Mute Dibatalkan')
                    .setDescription('Proses mute telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Send DM to target user before muting
            try {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`🔇 Anda telah di-mute di ${message.guild.name}`)
                    .setDescription(
                        `**Moderator:** ${message.author.tag}\n` +
                        `**Durasi:** ${ms(duration, { long: true })}\n` +
                        `**Berakhir:** <t:${Math.floor(muteEndTime.getTime() / 1000)}:F>\n` +
                        `**Alasan:** ${reason}\n` +
                        `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                        'Selama di-mute, Anda tidak dapat mengirim pesan, berbicara di voice channel, atau bereaksi pada pesan.'
                    )
                    .setColor('#f39c12')
                    .setThumbnail(message.guild.iconURL())
                    .setFooter({ text: message.guild.name })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                logger.warn(`Could not send DM to ${targetUser.user.tag}:`, error.message);
            }
            
            // Perform the mute (timeout)
            await targetUser.timeout(duration, `${reason} | Moderator: ${message.author.tag}`);
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ User Berhasil Di-mute')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Durasi:** ${ms(duration, { long: true })}\n` +
                    `**Berakhir:** <t:${Math.floor(muteEndTime.getTime() / 1000)}:F>\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setColor('#f39c12')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ text: `Mute akan berakhir pada ${muteEndTime.toLocaleString('id-ID')}` })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            // Around line 170, before using serverConfig
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'mute',
                target_user_id: targetUser.id,
                target_username: targetUser.user.username,
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    message_id: message.id,
                    duration: duration,
                    expires_at: muteEndTime.toISOString(),
                    target_roles: targetUser.roles.cache.map(role => role.name).join(', '),
                    target_joined_at: targetUser.joinedAt?.toISOString()
                }
            });
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🔇 Member Muted')
                        .setDescription(
                            `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Durasi:** ${ms(duration, { long: true })}\n` +
                            `**Berakhir:** <t:${Math.floor(muteEndTime.getTime() / 1000)}:F>\n` +
                            `**Alasan:** ${reason}`
                        )
                        .setColor('#f39c12')
                        .setThumbnail(targetUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            logger.info(`${message.author.tag} muted ${targetUser.user.tag} in ${message.guild.name} for ${ms(duration, { long: true })}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in mute command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat melakukan mute. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};