const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'bannedwords',
        description: 'Kelola kata-kata terlarang di server',
        usage: 'bannedwords [add/remove/list] [word]',
        aliases: ['blacklist', 'badwords', 'filter'],
        cooldown: 3
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                return message.reply('❌ Anda harus memiliki permission Manage Messages untuk menggunakan command ini!');
            }
            
            const serverConfig = new ServerConfig();
            
            // If no arguments, show help
            if (args.length === 0) {
                return await this.showHelp(message);
            }
            
            const action = args[0].toLowerCase();
            
            switch (action) {
                case 'add':
                case 'create':
                    return await this.addBannedWord(message, args.slice(1), serverConfig);
                    
                case 'remove':
                case 'delete':
                case 'rm':
                    return await this.removeBannedWord(message, args.slice(1), serverConfig);
                    
                case 'list':
                case 'show':
                case 'view':
                    return await this.listBannedWords(message, serverConfig);
                    
                case 'clear':
                case 'removeall':
                    return await this.clearAllBannedWords(message, serverConfig);
                    
                case 'test':
                    return await this.testWord(message, args.slice(1), serverConfig);
                    
                default:
                    return await this.showHelp(message);
            }
            
        } catch (error) {
            logger.error('Error in bannedwords command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Terjadi kesalahan saat mengelola banned words. Silakan coba lagi.')
                .setColor('#e74c3c')
                .setTimestamp();
            
            await message.reply({ embeds: [errorEmbed] }).catch(() => {});
        }
    },
    
    async showHelp(message) {
        const embed = new EmbedBuilder()
            .setTitle('🚫 Banned Words Management')
            .setDescription(
                'Kelola kata-kata terlarang di server ini.\n\n' +
                '**Commands yang tersedia:**\n\n' +
                '• `bannedwords add <word>` - Tambah kata terlarang\n' +
                '• `bannedwords remove <word>` - Hapus kata terlarang\n' +
                '• `bannedwords list` - Lihat semua kata terlarang\n' +
                '• `bannedwords clear` - Hapus semua kata terlarang\n' +
                '• `bannedwords test <text>` - Test apakah text mengandung kata terlarang\n\n' +
                '**Catatan:**\n' +
                '• Kata-kata akan difilter secara case-insensitive\n' +
                '• Mendukung wildcard (*) untuk pattern matching\n' +
                '• Pesan yang mengandung kata terlarang akan dihapus otomatis'
            )
            .setColor('#e74c3c')
            .setFooter({ text: `Server: ${message.guild.name}` })
            .setTimestamp();
        
        return await message.reply({ embeds: [embed] });
    },
    
    async addBannedWord(message, args, serverConfig) {
        if (args.length === 0) {
            return message.reply('❌ Penggunaan: `bannedwords add <word>`\nContoh: `bannedwords add spam`');
        }
        
        const word = args.join(' ').toLowerCase().trim();
        
        if (word.length < 2) {
            return message.reply('❌ Kata terlarang harus minimal 2 karakter!');
        }
        
        if (word.length > 100) {
            return message.reply('❌ Kata terlarang maksimal 100 karakter!');
        }
        
        // Check if word already exists
        const existingWords = await serverConfig.getBannedWords(message.guild.id);
        const wordExists = existingWords.some(bannedWord => bannedWord.word.toLowerCase() === word);
        
        if (wordExists) {
            return message.reply('❌ Kata tersebut sudah ada dalam daftar banned words!');
        }
        
        // Add the banned word
        await serverConfig.addBannedWord(message.guild.id, word, message.author.id);
        
        // Log the action
        await serverConfig.addModerationLog({
            guild_id: message.guild.id,
            user_id: message.author.id,
            moderator_id: message.author.id,
            action: 'banned_word_added',
            reason: `Added banned word: ${word}`,
            timestamp: new Date()
        });
        
        const embed = new EmbedBuilder()
            .setTitle('✅ Banned Word Ditambahkan')
            .setDescription(`Kata "**${word}**" telah ditambahkan ke daftar banned words.`)
            .setColor('#2ecc71')
            .setFooter({ text: `Ditambahkan oleh: ${message.author.username}` })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
        
        // Send to modlog if configured
        const serverSettings = await serverConfig.getServerSettings(message.guild.id);
        if (serverSettings.modlog_channel_id) {
            const modlogChannel = message.guild.channels.cache.get(serverSettings.modlog_channel_id);
            if (modlogChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('🚫 Banned Word Added')
                    .addFields(
                        { name: 'Word', value: `\`${word}\``, inline: true },
                        { name: 'Added by', value: `${message.author} (${message.author.id})`, inline: true },
                        { name: 'Channel', value: `${message.channel}`, inline: true }
                    )
                    .setColor('#e74c3c')
                    .setTimestamp();
                
                await modlogChannel.send({ embeds: [logEmbed] }).catch(() => {});
            }
        }
    },
    
    async removeBannedWord(message, args, serverConfig) {
        if (args.length === 0) {
            return message.reply('❌ Penggunaan: `bannedwords remove <word>`\nContoh: `bannedwords remove spam`');
        }
        
        const word = args.join(' ').toLowerCase().trim();
        
        // Check if word exists
        const existingWords = await serverConfig.getBannedWords(message.guild.id);
        const wordExists = existingWords.find(bannedWord => bannedWord.word.toLowerCase() === word);
        
        if (!wordExists) {
            return message.reply('❌ Kata tersebut tidak ada dalam daftar banned words!');
        }
        
        // Remove the banned word
        await serverConfig.removeBannedWord(message.guild.id, word);
        
        // Log the action
        await serverConfig.addModerationLog({
            guild_id: message.guild.id,
            user_id: message.author.id,
            moderator_id: message.author.id,
            action: 'banned_word_removed',
            reason: `Removed banned word: ${word}`,
            timestamp: new Date()
        });
        
        const embed = new EmbedBuilder()
            .setTitle('✅ Banned Word Dihapus')
            .setDescription(`Kata "**${word}**" telah dihapus dari daftar banned words.`)
            .setColor('#2ecc71')
            .setFooter({ text: `Dihapus oleh: ${message.author.username}` })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
        
        // Send to modlog if configured
        const serverSettings = await serverConfig.getServerSettings(message.guild.id);
        if (serverSettings.modlog_channel_id) {
            const modlogChannel = message.guild.channels.cache.get(serverSettings.modlog_channel_id);
            if (modlogChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('✅ Banned Word Removed')
                    .addFields(
                        { name: 'Word', value: `\`${word}\``, inline: true },
                        { name: 'Removed by', value: `${message.author} (${message.author.id})`, inline: true },
                        { name: 'Channel', value: `${message.channel}`, inline: true }
                    )
                    .setColor('#2ecc71')
                    .setTimestamp();
                
                await modlogChannel.send({ embeds: [logEmbed] }).catch(() => {});
            }
        }
    },
    
    async listBannedWords(message, serverConfig) {
        const bannedWords = await serverConfig.getBannedWords(message.guild.id);
        
        const embed = new EmbedBuilder()
            .setTitle(`🚫 Banned Words - ${message.guild.name}`)
            .setColor('#e74c3c')
            .setTimestamp();
        
        if (bannedWords.length === 0) {
            embed.setDescription('✅ Tidak ada banned words yang dikonfigurasi di server ini.');
            return await message.reply({ embeds: [embed] });
        }
        
        embed.setDescription(`**Total:** ${bannedWords.length} kata terlarang\n\n`);
        
        // Group words by pages (Discord embed field limit)
        const wordsPerPage = 20;
        const totalPages = Math.ceil(bannedWords.length / wordsPerPage);
        const currentPage = 1; // For now, just show first page
        
        const startIndex = (currentPage - 1) * wordsPerPage;
        const endIndex = Math.min(startIndex + wordsPerPage, bannedWords.length);
        const pageWords = bannedWords.slice(startIndex, endIndex);
        
        // Sort words alphabetically
        pageWords.sort((a, b) => a.word.localeCompare(b.word));
        
        let wordsList = '';
        for (let i = 0; i < pageWords.length; i++) {
            const bannedWord = pageWords[i];
            const addedDate = new Date(bannedWord.created_at).toLocaleDateString('id-ID');
            
            let addedBy = 'Unknown';
            try {
                const user = await message.client.users.fetch(bannedWord.added_by);
                addedBy = user.username;
            } catch (error) {
                // Keep default 'Unknown'
            }
            
            wordsList += `${i + 1}. \`${bannedWord.word}\` *(${addedBy}, ${addedDate})*\n`;
        }
        
        embed.addFields({
            name: `📋 Daftar Kata Terlarang (${startIndex + 1}-${endIndex} dari ${bannedWords.length})`,
            value: wordsList || 'No words found',
            inline: false
        });
        
        if (totalPages > 1) {
            embed.setFooter({ text: `Halaman ${currentPage}/${totalPages} • Server: ${message.guild.name}` });
        } else {
            embed.setFooter({ text: `Server: ${message.guild.name}` });
        }
        
        return await message.reply({ embeds: [embed] });
    },
    
    async clearAllBannedWords(message, serverConfig) {
        // Additional permission check for clearing all words
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply('❌ Anda harus memiliki permission Administrator untuk menghapus semua banned words!');
        }
        
        const bannedWords = await serverConfig.getBannedWords(message.guild.id);
        
        if (bannedWords.length === 0) {
            return message.reply('❌ Tidak ada banned words untuk dihapus.');
        }
        
        // Confirmation embed
        const confirmEmbed = new EmbedBuilder()
            .setTitle('⚠️ Konfirmasi Hapus Semua Banned Words')
            .setDescription(
                `Apakah Anda yakin ingin menghapus **${bannedWords.length} banned words** dari server ini?\n\n` +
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
                // Clear all banned words
                await serverConfig.clearAllBannedWords(message.guild.id);
                
                // Log the action
                await serverConfig.addModerationLog({
                    guild_id: message.guild.id,
                    user_id: message.author.id,
                    moderator_id: message.author.id,
                    action: 'banned_words_cleared',
                    reason: `Cleared ${bannedWords.length} banned words`,
                    timestamp: new Date()
                });
                
                const successEmbed = new EmbedBuilder()
                    .setTitle('✅ Banned Words Dihapus')
                    .setDescription(`Berhasil menghapus **${bannedWords.length} banned words** dari server.`)
                    .setColor('#2ecc71')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [successEmbed], content: null });
                
            } else {
                const cancelEmbed = new EmbedBuilder()
                    .setTitle('❌ Dibatalkan')
                    .setDescription('Penghapusan banned words dibatalkan.')
                    .setColor('#95a5a6')
                    .setTimestamp();
                
                await confirmMessage.edit({ embeds: [cancelEmbed], content: null });
            }
            
        } catch (error) {
            const timeoutEmbed = new EmbedBuilder()
                .setTitle('⏰ Timeout')
                .setDescription('Konfirmasi timeout. Penghapusan banned words dibatalkan.')
                .setColor('#95a5a6')
                .setTimestamp();
            
            await confirmMessage.edit({ embeds: [timeoutEmbed], content: null }).catch(() => {});
        }
    },
    
    async testWord(message, args, serverConfig) {
        if (args.length === 0) {
            return message.reply('❌ Penggunaan: `bannedwords test <text>`\nContoh: `bannedwords test hello world spam`');
        }
        
        const testText = args.join(' ');
        const bannedWords = await serverConfig.getBannedWords(message.guild.id);
        
        if (bannedWords.length === 0) {
            return message.reply('❌ Tidak ada banned words yang dikonfigurasi untuk ditest.');
        }
        
        // Check for banned words
        const foundWords = [];
        const testTextLower = testText.toLowerCase();
        
        for (const bannedWord of bannedWords) {
            const word = bannedWord.word.toLowerCase();
            
            // Simple wildcard support
            if (word.includes('*')) {
                const regex = new RegExp(word.replace(/\*/g, '.*'), 'i');
                if (regex.test(testText)) {
                    foundWords.push(bannedWord.word);
                }
            } else {
                // Exact word matching (with word boundaries)
                const wordRegex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                if (wordRegex.test(testText)) {
                    foundWords.push(bannedWord.word);
                }
            }
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🔍 Test Banned Words')
            .setColor(foundWords.length > 0 ? '#e74c3c' : '#2ecc71')
            .setTimestamp();
        
        if (foundWords.length > 0) {
            embed.setDescription(
                `❌ **Text mengandung ${foundWords.length} banned word(s):**\n\n` +
                `**Kata terlarang ditemukan:**\n${foundWords.map(word => `• \`${word}\``).join('\n')}\n\n` +
                `**Text yang ditest:**\n\`\`\`${testText}\`\`\``
            );
        } else {
            embed.setDescription(
                `✅ **Text aman - tidak mengandung banned words**\n\n` +
                `**Text yang ditest:**\n\`\`\`${testText}\`\`\``
            );
        }
        
        embed.setFooter({ text: `Total banned words: ${bannedWords.length}` });
        
        return await message.reply({ embeds: [embed] });
    }
};