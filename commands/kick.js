const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'kick',
        description: 'Kick member dari server',
        usage: 'kick <@user|user_id> [alasan]',
        aliases: ['tendang'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
                return message.reply('❌ Anda tidak memiliki permission untuk kick member!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.KickMembers)) {
                return message.reply('❌ Bot tidak memiliki permission untuk kick member!');
            }
            
            // Check arguments
            if (args.length < 1) {
                return message.reply('❌ Penggunaan: `kick <@user|user_id> [alasan]`');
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
                return message.reply('❌ User tidak ditemukan atau bukan member server ini!');
            }
            
            // Check if target is the command user
            if (targetUser.id === message.author.id) {
                return message.reply('❌ Anda tidak bisa kick diri sendiri!');
            }
            
            // Check if target is bot
            if (targetUser.user.bot && targetUser.id === message.client.user.id) {
                return message.reply('❌ Bot tidak bisa kick dirinya sendiri!');
            }
            
            // Check role hierarchy
            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ Anda tidak bisa kick member dengan role yang sama atau lebih tinggi!');
            }
            
            // Get reason
            const reason = args.slice(1).join(' ') || 'Tidak ada alasan yang diberikan';
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Kick')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin kick member ini?**'
                )
                .setColor('#ff9500')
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
                    .setTitle('❌ Kick Dibatalkan')
                    .setDescription('Proses kick telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Send DM to target user before kicking
            try {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`🦶 Anda telah di-kick dari ${message.guild.name}`)
                    .setDescription(
                        `**Moderator:** ${message.author.tag}\n` +
                        `**Alasan:** ${reason}\n` +
                        `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
                        'Anda dapat bergabung kembali ke server ini kapan saja.'
                    )
                    .setColor('#ff9500')
                    .setThumbnail(message.guild.iconURL())
                    .setFooter({ text: message.guild.name })
                    .setTimestamp();
                
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (error) {
                logger.warn(`Could not send DM to ${targetUser.user.tag}:`, error.message);
            }
            
            // Perform the kick
            await targetUser.kick(reason);
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Member Berhasil Di-kick')
                .setDescription(
                    `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setColor('#e74c3c')
                .setThumbnail(targetUser.user.displayAvatarURL())
                .setFooter({ text: `Member dapat bergabung kembali kapan saja` })
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [successEmbed] });
            
            // Log to database
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            await serverConfig.addModerationLog(
                message.guild.id,     // guildId ✓
                targetUser.id,        // userId ✓
                message.author.id,    // moderatorId ✓
                'kick',              // action ✓
                reason,              // reason ✓
                null                 // duration ✓
            );
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🦶 Member Kicked')
                        .setDescription(
                            `**Target:** ${targetUser.user.tag} (${targetUser.id})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Channel:** ${message.channel}\n` +
                            `**Alasan:** ${reason}`
                        )
                        .setColor('#ff9500')
                        .setThumbnail(targetUser.user.displayAvatarURL())
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            logger.info(`${message.author.tag} kicked ${targetUser.user.tag} from ${message.guild.name}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in kick command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat melakukan kick. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};