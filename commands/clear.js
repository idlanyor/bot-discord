const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'clear',
        description: 'Hapus pesan secara massal',
        usage: 'clear <jumlah> [@user] [alasan]',
        aliases: ['purge', 'delete'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                return message.reply('❌ Anda tidak memiliki permission untuk menghapus pesan!');
            }
            
            // Check if bot has permission
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ManageMessages)) {
                return message.reply('❌ Bot tidak memiliki permission untuk menghapus pesan!');
            }
            
            // Check arguments
            if (args.length < 1) {
                return message.reply('❌ Penggunaan: `clear <jumlah> [@user] [alasan]`\n\nContoh:\n• `clear 10` - Hapus 10 pesan terakhir\n• `clear 5 @user` - Hapus 5 pesan terakhir dari user tertentu\n• `clear 20 spam cleanup` - Hapus 20 pesan dengan alasan');
            }
            
            // Parse amount
            const amount = parseInt(args[0]);
            if (isNaN(amount) || amount < 1 || amount > 100) {
                return message.reply('❌ Jumlah pesan harus berupa angka antara 1-100!');
            }
            
            // Parse target user (optional)
            let targetUser = null;
            let reason = 'Tidak ada alasan yang diberikan';
            
            if (args.length > 1) {
                const userMention = args[1];
                
                // Check if second argument is a user mention
                if (userMention.startsWith('<@') && userMention.endsWith('>')) {
                    const userId = userMention.slice(2, -1).replace('!', '');
                    targetUser = await message.guild.members.fetch(userId).catch(() => null);
                    
                    if (targetUser) {
                        reason = args.slice(2).join(' ') || reason;
                    } else {
                        reason = args.slice(1).join(' ');
                    }
                } else {
                    reason = args.slice(1).join(' ');
                }
            }
            
            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('⚠️ Konfirmasi Hapus Pesan')
                .setDescription(
                    `**Channel:** ${message.channel}\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Jumlah:** ${amount} pesan\n` +
                    `**Target User:** ${targetUser ? targetUser.user.tag : 'Semua user'}\n` +
                    `**Alasan:** ${reason}\n\n` +
                    '**Apakah Anda yakin ingin menghapus pesan-pesan ini?**\n' +
                    '⚠️ **Peringatan:** Pesan yang sudah dihapus tidak dapat dikembalikan!'
                )
                .setColor('#e74c3c')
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
                    .setTitle('❌ Penghapusan Dibatalkan')
                    .setDescription('Proses penghapusan pesan telah dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed] });
                return;
            }
            
            // Delete the confirmation messages first
            try {
                await confirmMessage.delete();
                await collected.first().delete();
                await message.delete();
            } catch (error) {
                logger.warn('Could not delete confirmation messages:', error.message);
            }
            
            // Fetch messages to delete
            let messagesToDelete;
            
            if (targetUser) {
                // Fetch more messages to filter by user
                const fetchedMessages = await message.channel.messages.fetch({ limit: Math.min(amount * 3, 100) });
                messagesToDelete = fetchedMessages.filter(msg => msg.author.id === targetUser.id).first(amount);
            } else {
                // Fetch messages normally
                messagesToDelete = await message.channel.messages.fetch({ limit: amount });
            }
            
            if (messagesToDelete.size === 0) {
                const noMessagesEmbed = new EmbedBuilder()
                    .setTitle('❌ Tidak Ada Pesan')
                    .setDescription(targetUser ? 
                        `Tidak ditemukan pesan dari ${targetUser.user.tag} untuk dihapus.` :
                        'Tidak ditemukan pesan untuk dihapus.'
                    )
                    .setColor('#e74c3c')
                    .setTimestamp();
                
                const noMsgReply = await message.channel.send({ embeds: [noMessagesEmbed] });
                setTimeout(() => noMsgReply.delete().catch(() => {}), 5000);
                return;
            }
            
            // Filter out messages older than 14 days (Discord limitation)
            const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
            const validMessages = messagesToDelete.filter(msg => msg.createdTimestamp > twoWeeksAgo);
            const oldMessages = messagesToDelete.size - validMessages.size;
            
            if (validMessages.size === 0) {
                const oldMessagesEmbed = new EmbedBuilder()
                    .setTitle('❌ Pesan Terlalu Lama')
                    .setDescription('Semua pesan yang dipilih lebih dari 14 hari dan tidak dapat dihapus secara massal.')
                    .setColor('#e74c3c')
                    .setTimestamp();
                
                const oldMsgReply = await message.channel.send({ embeds: [oldMessagesEmbed] });
                setTimeout(() => oldMsgReply.delete().catch(() => {}), 5000);
                return;
            }
            
            // Store message info for logging before deletion
            const deletedMessagesInfo = validMessages.map(msg => ({
                id: msg.id,
                author: msg.author.tag,
                author_id: msg.author.id,
                content: msg.content.substring(0, 100) + (msg.content.length > 100 ? '...' : ''),
                created_at: msg.createdAt.toISOString(),
                attachments: msg.attachments.size,
                embeds: msg.embeds.length
            }));
            
            // Perform bulk delete
            let deletedCount = 0;
            try {
                if (validMessages.size === 1) {
                    // Single message deletion
                    await validMessages.first().delete();
                    deletedCount = 1;
                } else {
                    // Bulk deletion
                    await message.channel.bulkDelete(validMessages, true);
                    deletedCount = validMessages.size;
                }
            } catch (error) {
                logger.error('Error during message deletion:', error);
                
                const errorEmbed = new EmbedBuilder()
                    .setTitle('❌ Error Menghapus Pesan')
                    .setDescription('Terjadi kesalahan saat menghapus pesan. Beberapa pesan mungkin tidak dapat dihapus.')
                    .setColor('#e74c3c')
                    .setTimestamp();
                
                const errorReply = await message.channel.send({ embeds: [errorEmbed] });
                setTimeout(() => errorReply.delete().catch(() => {}), 5000);
                return;
            }
            
            // Create success embed
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Pesan Berhasil Dihapus')
                .setDescription(
                    `**Channel:** ${message.channel}\n` +
                    `**Moderator:** ${message.author.tag}\n` +
                    `**Pesan Dihapus:** ${deletedCount}\n` +
                    `**Target User:** ${targetUser ? targetUser.user.tag : 'Semua user'}\n` +
                    `**Alasan:** ${reason}\n` +
                    `**Waktu:** <t:${Math.floor(Date.now() / 1000)}:F>` +
                    (oldMessages > 0 ? `\n\n⚠️ ${oldMessages} pesan diabaikan (lebih dari 14 hari)` : '')
                )
                .setColor('#2ecc71')
                .setFooter({ text: `${deletedCount} pesan dihapus` })
                .setTimestamp();
            
            const successReply = await message.channel.send({ embeds: [successEmbed] });
            
            // Auto-delete success message after 10 seconds
            setTimeout(() => successReply.delete().catch(() => {}), 10000);
            
            // Log to database
            const serverConfig = new ServerConfig();
            await serverConfig.addModerationLog(message.guild.id, {
                type: 'clear',
                target_user_id: targetUser?.id || null,
                target_username: targetUser?.user.username || 'All users',
                moderator_user_id: message.author.id,
                moderator_username: message.author.username,
                reason: reason,
                details: {
                    channel_id: message.channel.id,
                    channel_name: message.channel.name,
                    messages_deleted: deletedCount,
                    messages_requested: amount,
                    old_messages_skipped: oldMessages,
                    deleted_messages: deletedMessagesInfo
                }
            });
            
            // Send to moderation log channel if configured
            const config = await serverConfig.getServerSettings(message.guild.id);
            if (config.modlog_channel_id && config.modlog_channel_id !== message.channel.id) {
                const modlogChannel = message.guild.channels.cache.get(config.modlog_channel_id);
                if (modlogChannel) {
                    const modlogEmbed = new EmbedBuilder()
                        .setTitle('🗑️ Messages Cleared')
                        .setDescription(
                            `**Channel:** ${message.channel} (${message.channel.name})\n` +
                            `**Moderator:** ${message.author.tag} (${message.author.id})\n` +
                            `**Target User:** ${targetUser ? `${targetUser.user.tag} (${targetUser.id})` : 'All users'}\n` +
                            `**Messages Deleted:** ${deletedCount}\n` +
                            `**Reason:** ${reason}` +
                            (oldMessages > 0 ? `\n**Old Messages Skipped:** ${oldMessages}` : '')
                        )
                        .setColor('#e74c3c')
                        .setFooter({ text: `Case ID: ${Date.now()}` })
                        .setTimestamp();
                    
                    // Add sample of deleted messages if any
                    if (deletedMessagesInfo.length > 0) {
                        const sampleMessages = deletedMessagesInfo.slice(0, 3).map(msg => 
                            `**${msg.author}:** ${msg.content}`
                        ).join('\n');
                        
                        modlogEmbed.addFields({
                            name: 'Sample Deleted Messages',
                            value: sampleMessages || 'No content to display',
                            inline: false
                        });
                    }
                    
                    await modlogChannel.send({ embeds: [modlogEmbed] }).catch(() => {});
                }
            }
            
            logger.info(`${message.author.tag} cleared ${deletedCount} messages in ${message.channel.name} (${message.guild.name}). Target: ${targetUser ? targetUser.user.tag : 'All users'}. Reason: ${reason}`);
            
        } catch (error) {
            logger.error('Error in clear command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat menghapus pesan. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    }
};