const { Events, EmbedBuilder } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
    name: Events.GuildCreate,
    execute(guild) {
        logger.info(`Bot bergabung dengan server baru: ${guild.name} (ID: ${guild.id})`);
        logger.info(`Server memiliki ${guild.memberCount} anggota`);
        
        // Cari channel untuk mengirim pesan welcome
        const welcomeChannel = guild.channels.cache.find(channel => 
            channel.type === 0 && // TEXT channel
            (channel.name.includes('general') || 
             channel.name.includes('bot') || 
             channel.name.includes('werewolf'))
        ) || guild.systemChannel;
        
        if (welcomeChannel && welcomeChannel.permissionsFor(guild.members.me).has(['SendMessages', 'EmbedLinks'])) {
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🐺 Selamat Datang di Werewolf Bot!')
                .setDescription(
                    'Terima kasih telah mengundang bot Werewolf!\n\n' +
                    '**Cara Memulai:**\n' +
                    '• Ketik `ww bantuan` untuk melihat semua perintah\n' +
                    '• Ketik `ww buat` untuk membuat game baru\n' +
                    '• Minimal 4 pemain untuk memulai permainan\n\n' +
                    '**Fitur Utama:**\n' +
                    '🎮 Permainan Werewolf lengkap dengan semua peran\n' +
                    '🖼️ Gambar interaktif untuk setiap fase\n' +
                    '🇮🇩 Antarmuka dalam Bahasa Indonesia\n' +
                    '⚡ Mendukung multiple game bersamaan'
                )
                .setColor('#FF6B35')
                .setThumbnail(guild.members.me.user.displayAvatarURL())
                .setFooter({ 
                    text: 'Selamat bermain! 🎉',
                    iconURL: guild.members.me.user.displayAvatarURL()
                })
                .setTimestamp();
            
            welcomeChannel.send({ embeds: [welcomeEmbed] })
                .then(() => logger.info(`Welcome message sent to ${guild.name}`))
                .catch(error => logger.error(`Failed to send welcome message to ${guild.name}:`, error));
        }
    }
};