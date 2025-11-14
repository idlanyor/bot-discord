// Hapus import GameManager karena tidak dibutuhkan lagi
// const GameManager = require('../game/GameManager'); <- HAPUS BARIS INI
const CommandHandler = require('../utils/CommandHandler');
const { errorHandler, logger } = require('../utils/ErrorHandler');
const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');

const commandHandler = new CommandHandler();

// Define command categories
const WEREWOLF_COMMANDS = [
    'buat', 'gabung', 'keluar', 'mulai', 'akhiri', 'status',
    'vote', 'unvote', 'bunuh', 'lihat', 'lindungi', 'obat', 'tembak', 'hidupkan',
    'bantuan', 'help', 'rules', 'roles', 'stats'
];

const MODERATION_COMMANDS = [
    'ban', 'kick', 'mute', 'unmute', 'unban', 'warn', 'warnings', 'clear',
    'config', 'automod', 'bannedwords', 'modlog'
];

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        if (message.author.bot) return;
        
        // First, check for banned words (only in guilds)
        if (message.guild) {
            try {
                await this.checkBannedWords(message);
            } catch (error) {
                logger.error('Error checking banned words:', error);
            }
        }
        
        // Dual prefix system
        let prefix = null;
        let commandType = null;
        
        if (message.content.startsWith('ww')) {
            prefix = 'ww';
            commandType = 'werewolf';
        } else if (message.content.startsWith('!')) {
            prefix = '!';
            commandType = 'moderation';
        } else {
            return; // No valid prefix found
        }
        
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();
        
        if (!commandName) {
            const helpMessage = commandType === 'werewolf' 
                ? '❌ Silakan masukkan perintah. Ketik `ww bantuan` untuk melihat daftar perintah werewolf.'
                : '❌ Silakan masukkan perintah. Ketik `!config` untuk melihat pengaturan moderasi.';
            return message.reply(helpMessage);
        }
        
        // Validate command against prefix type
        if (commandType === 'werewolf' && !WEREWOLF_COMMANDS.includes(commandName)) {
            // Check if it's a moderation command used with wrong prefix
            if (MODERATION_COMMANDS.includes(commandName)) {
                return message.reply(`❌ Command \`${commandName}\` harus menggunakan prefix \`!\`. Contoh: \`!${commandName}\``);
            }
        } else if (commandType === 'moderation' && !MODERATION_COMMANDS.includes(commandName)) {
            // Check if it's a werewolf command used with wrong prefix
            if (WEREWOLF_COMMANDS.includes(commandName)) {
                return message.reply(`❌ Command \`${commandName}\` harus menggunakan prefix \`ww\`. Contoh: \`ww ${commandName}\``);
            }
        }
        
        try {
            // Hapus baris berikut:
            // const GameManager = require('../game/GameManager');
            // const gameManager = new GameManager();
            
            // Langsung gunakan client.games yang sudah diinisialisasi
            await commandHandler.handleCommand(message, commandName, args, message.client.games, commandType);
        } catch (error) {
            const context = {
                type: 'message_handler',
                command: commandName,
                prefix: prefix,
                commandType: commandType,
                userId: message.author.id,
                guildId: message.guild?.id,
                channelId: message.channel.id
            };
            
            errorHandler.logError(error, context);
            const userMessage = errorHandler.createUserMessage(error, context);
            message.reply(userMessage);
        }
    },
    
    async checkBannedWords(message) {
        try {
            const serverConfig = new ServerConfig();
            
            // Check moderation settings
            const modSettings = await serverConfig.getModerationSettings(message.guild.id);
            if (!modSettings.enabled) return;
            
            // Skip if user has moderate permissions (moderators can bypass filter)
            if (message.member && message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                return;
            }
            
            // Get banned words for this server
            const bannedWords = await serverConfig.getBannedWords(message.guild.id);
            if (bannedWords.length === 0) return;
            
            // Check message content for banned words
            const messageContent = message.content.toLowerCase();
            const foundWords = [];
            
            for (const bannedWord of bannedWords) {
                const word = bannedWord.word.toLowerCase();
                
                // Simple wildcard support
                if (word.includes('*')) {
                    const regex = new RegExp(word.replace(/\*/g, '.*'), 'i');
                    if (regex.test(message.content)) {
                        foundWords.push(bannedWord.word);
                    }
                } else {
                    // Exact word matching (with word boundaries)
                    const wordRegex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                    if (wordRegex.test(message.content)) {
                        foundWords.push(bannedWord.word);
                    }
                }
            }
            
            // If banned words found, take action
            if (foundWords.length > 0) {
                await this.handleBannedWords(message, foundWords, serverConfig, modSettings);
            }
            
        } catch (error) {
            logger.error('Error in banned words filter:', error);
        }
    },
    
    async handleBannedWords(message, foundWords, serverConfig, modSettings) {
        try {
            // Delete the message
            await message.delete().catch(() => {
                logger.warn(`Could not delete message with banned words in ${message.guild.name}`);
            });
            
            // Create warning embed for user
            const warningEmbed = new EmbedBuilder()
                .setTitle('⚠️ Pesan Dihapus')
                .setDescription(
                    `${message.author}, pesan Anda telah dihapus karena mengandung kata-kata terlarang.\n\n` +
                    `**Kata terlarang yang ditemukan:** ${foundWords.length}\n` +
                    `**Channel:** ${message.channel}\n\n` +
                    '*Harap perhatikan aturan server dan gunakan bahasa yang sopan.*'
                )
                .setColor('#e74c3c')
                .setFooter({ text: `Server: ${message.guild.name}` })
                .setTimestamp();
            
            // Send warning message (will auto-delete after 10 seconds)
            const warningMessage = await message.channel.send({ embeds: [warningEmbed] });
            setTimeout(() => {
                warningMessage.delete().catch(() => {});
            }, 10000);
            
            // Log the action
            await serverConfig.addModerationLog({
                guild_id: message.guild.id,
                user_id: message.author.id,
                moderator_id: message.client.user.id, // Bot as moderator
                action: 'message_deleted_banned_words',
                reason: `Message contained banned words: ${foundWords.join(', ')}`,
                timestamp: new Date(),
                additional_info: JSON.stringify({
                    channel_id: message.channel.id,
                    message_content: message.content.substring(0, 500), // Limit content length
                    banned_words_found: foundWords
                })
            });
            
            // Send to modlog if configured
            const serverSettings = await serverConfig.getServerSettings(message.guild.id);
            if (serverSettings.modlog_channel_id) {
                const modlogChannel = message.guild.channels.cache.get(serverSettings.modlog_channel_id);
                if (modlogChannel && modlogChannel.id !== message.channel.id) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle('🚫 Message Deleted - Banned Words')
                        .addFields(
                            { name: 'User', value: `${message.author} (${message.author.id})`, inline: true },
                            { name: 'Channel', value: `${message.channel}`, inline: true },
                            { name: 'Banned Words Found', value: foundWords.map(word => `\`${word}\``).join(', '), inline: false },
                            { name: 'Original Message', value: `\`\`\`${message.content.substring(0, 1000)}\`\`\``, inline: false }
                        )
                        .setColor('#e74c3c')
                        .setTimestamp();
                    
                    await modlogChannel.send({ embeds: [logEmbed] }).catch(() => {});
                }
            }
            
            // Send DM to user if enabled
            if (modSettings.dm_on_action) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setTitle(`⚠️ Pesan Dihapus - ${message.guild.name}`)
                        .setDescription(
                            `Pesan Anda di **${message.guild.name}** telah dihapus karena mengandung kata-kata terlarang.\n\n` +
                            `**Channel:** ${message.channel.name}\n` +
                            `**Alasan:** Mengandung ${foundWords.length} kata terlarang\n\n` +
                            'Harap perhatikan aturan server dan gunakan bahasa yang sopan. ' +
                            'Pelanggaran berulang dapat mengakibatkan tindakan moderasi lebih lanjut.'
                        )
                        .setColor('#e74c3c')
                        .setFooter({ text: `Server: ${message.guild.name}` })
                        .setTimestamp();
                    
                    await message.author.send({ embeds: [dmEmbed] });
                } catch (error) {
                    logger.warn(`Could not send DM to ${message.author.tag} about banned words`);
                }
            }
            
        } catch (error) {
            logger.error('Error handling banned words:', error);
        }
    }
};