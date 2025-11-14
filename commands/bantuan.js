const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'bantuan',
        description: 'Menampilkan daftar perintah bot Werewolf'
    },
    
    execute(message, args) {
        const helpEmbed = new EmbedBuilder()
            .setTitle('🐺 Bantuan Bot Werewolf')
            .setDescription('Berikut adalah daftar perintah yang tersedia:')
            .setColor('#FF6B35')
            .addFields(
                {
                    name: '🎮 **Perintah Game**',
                    value: 
                        '`ww buat` - Membuat game baru\n' +
                        '`ww gabung` - Bergabung ke game\n' +
                        '`ww mulai` - Memulai permainan\n' +
                        '`ww keluar` - Keluar dari game\n' +
                        '`ww hapus` - Menghapus game (creator only)',
                    inline: false
                },
                {
                    name: '📊 **Perintah Info**',
                    value:
                        '`ww pemain` - Melihat daftar pemain\n' +
                        '`ww peran` - Info tentang peran\n' +
                        '`ww status` - Status game saat ini\n' +
                        '`ww aturan` - Aturan permainan',
                    inline: false
                },
                {
                    name: '🗳️ **Perintah Dalam Game**',
                    value:
                        '`ww vote [nomor]` - Vote pemain (fase voting)\n' +
                        '`ww aksi [target]` - Gunakan kemampuan peran\n' +
                        '`ww lewati` - Lewati giliran aksi',
                    inline: false
                }
            )
            .setFooter({ 
                text: 'Minimal 4 pemain untuk memulai • Maksimal 15 pemain',
                iconURL: message.client.user.displayAvatarURL()
            })
            .setTimestamp();
        
        message.reply({ embeds: [helpEmbed] });
    }
};