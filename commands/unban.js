const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'unban',
        description: 'Unban user dari server',
        usage: 'unban <user_id> [alasan]',
        aliases: ['pardon'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk unban member!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Bot tidak memiliki permission untuk unban member!');
            }
            
            // Check arguments
            if (args.length < 1) {
                return message.reply('❌ Penggunaan: `unban <user_id> [alasan]`\n\nContoh:\n• `unban 123456789012345678` - Unban dengan alasan default\n• `unban 123456789012345678 appeal diterima` - Unban dengan alasan');
            }
            
            const userId = args[0];
            const reason = args.slice(1).join(' ') || 'Tidak ada alasan yang diberikan';
            
            // Validate user ID format
            if (!/^\d{17,19}$/.test(userId)) {
                return message.reply('❌ Format User ID tidak valid! User ID harus berupa angka 17-19 digit.');
            }
            
            // Check if user is actually banned
            let bannedUser;
            try {
                const bans = await message.guild.bans.fetch();
                bannedUser = bans.get(userId);
                
                if (!bannedUser) {
                    return message.reply('❌ User dengan ID tersebut tidak sedang di-ban!');
                }
            } catch (error) {
                return message.reply('❌ Gagal mengecek daftar ban. Pastikan User ID benar!');
            }
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Unban')
                .setDescription(
                    `**Target:** ${bannedUser.user.tag} (${bannedUser.user.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan Ban Asli:** ${bannedUser.reason || 'Tidak ada alasan'}\n` +
                    `**Alasan Unban:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin unban user ini?**'
                )
                .setColor('#f39c12')
                .setThumbnail(bannedUser.user.displayAvatarURL())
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
                    .setTitle('❌ Unban Dibatalkan')
                    .setDescription('Proses unban telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Perform the unban
            await message.guild.members.unban(userId, `${reason} | Moderator: ${message.author.tag}`);
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ User Berhasil Di-unban')
                .setDescription(
                    `**Target:** ${bannedUser.user.tag} (${bannedUser.user.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan Ban Asli:** ${bannedUser.reason || 'Tidak ada alasan'}\n` +
                    `**Alasan Unban:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setColor('#2ecc71')
                .setThumbnail(bannedUser.user.displayAvatarURL())
                .setFooter({ text: 'User sekarang dapat bergabung kembali ke server' })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            const serverConfig = new ServerConfig();
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'unban',
                target_user_id: bannedUser.user.id,
                target_username: bannedUser.user.username,
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    message_id: message.id,
                    original_ban_reason: bannedUser.reason || 'Tidak ada alasan',
                    unbanned_at: new Date().toISOString()
                }
            });
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🔓 Member Unbanned')
                        .setDescription(
                            `**Target:** ${bannedUser.user.tag} (${bannedUser.user.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Alasan Ban Asli:** ${bannedUser.reason || 'Tidak ada alasan'}\n` +
                            `**Alasan Unban:** ${reason}`
                        )
                        .setColor('#2ecc71')
                        .setThumbnail(bannedUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            // Try to send DM to unbanned user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`🎉 Anda telah di-unban dari ${message.guild.name}`)
                    .setDescription(
                        `**Moderator:** ${message.author.tag}\n` +
                        `**Alasan:** ${reason}\n` +
                        `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                        'Anda sekarang dapat bergabung kembali ke server!'
                    )
                    .setColor('#2ecc71')
                    .setThumbnail(message.guild.iconURL())
                    .setFooter({ text: message.guild.name })
                    .setTimestamp();
                
                await bannedUser.user.send({ embeds: [dmEmbed] });
            } catch (error) {
                logger.warn(`Could not send DM to ${bannedUser.user.tag}:`, error.message);
            }
            
            logger.info(`${message.author.tag} unbanned ${bannedUser.user.tag} from ${message.guild.name}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in unban command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat melakukan unban. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};