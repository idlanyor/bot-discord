const { EmbedBuilder } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
    data: {
        name: 'buat',
        description: 'Membuat game Werewolf baru'
    },
    
    execute(message, args, gameManager) { // ← Tambah parameter gameManager
        // Hapus baris ini: const gameManager = message.client.games;
        const guildId = message.guild.id;
        const channelId = message.channel.id;
        
        // Cek apakah sudah ada game aktif
        if (gameManager.hasGame(guildId)) {
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Game Sudah Ada')
                .setDescription('Sudah ada game Werewolf aktif di server ini!\nGunakan `ww hapus` untuk menghapus game yang ada.')
                .setColor('#FF0000');
            
            return message.reply({ embeds: [errorEmbed] });
        }
        
        // Buat game baru
        const game = gameManager.createGame(guildId, channelId, message.author);
        
        if (!game) {
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Gagal Membuat Game')
                .setDescription('Terjadi kesalahan saat membuat game. Silakan coba lagi.')
                .setColor('#FF0000');
            
            return message.reply({ embeds: [errorEmbed] });
        }
        
        // Tambah creator sebagai pemain pertama
        game.addPlayer(message.author);
        gameManager.addPlayerMapping(message.author.id, guildId);
        
        const successEmbed = new EmbedBuilder()
            .setTitle('🎮 Game Werewolf Dibuat!')
            .setDescription(
                `Game berhasil dibuat oleh ${message.author}!\n\n` +
                '**Cara Bergabung:**\n' +
                '• Ketik `ww gabung` untuk bergabung\n' +
                '• Minimal 4 pemain untuk memulai\n' +
                '• Maksimal 15 pemain\n\n' +
                '**Status Saat Ini:**\n' +
                `👥 Pemain: 1/15\n` +
                `🎯 Status: Menunggu pemain`
            )
            .setColor('#00FF00')
            .setFooter({ 
                text: 'Ketik "ww mulai" ketika siap bermain!',
                iconURL: message.client.user.displayAvatarURL()
            })
            .setTimestamp();
        
        message.reply({ embeds: [successEmbed] });
        
        logger.info(`Game created in ${message.guild.name} by ${message.author.tag}`);
    }
};