module.exports = {
    name: 'lindungi',
    aliases: ['protect', 'guard', 'jaga'],
    description: 'Kemampuan Guardian untuk melindungi pemain dari serangan Werewolf',
    usage: 'ww lindungi @pemain atau ww lindungi [nama pemain]',
    cooldown: 2,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        if (game.status !== 'playing') {
            return message.reply('❌ Game belum dimulai atau sudah berakhir.');
        }
        
        if (game.phase !== 'night') {
            return message.reply('❌ Kemampuan ini hanya dapat digunakan pada fase malam.');
        }
        
        const player = game.getPlayer(message.author.id);
        if (!player) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        if (!player.isAlive) {
            return message.reply('❌ Pemain yang sudah mati tidak dapat menggunakan kemampuan.');
        }
        
        if (player.role.name !== 'guardian') {
            return message.reply('❌ Hanya Guardian yang dapat menggunakan perintah ini.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan target. Contoh: `ww lindungi @pemain`');
        }
        
        // Parse target
        let targetId = null;
        let targetName = null;
        
        const mention = message.mentions.users.first();
        if (mention) {
            targetId = mention.id;
            targetName = mention.username;
        } else {
            const searchName = args.join(' ').toLowerCase();
            const targetPlayer = Array.from(game.players.values()).find(player => 
                player.name.toLowerCase().includes(searchName) && player.isAlive
            );
            
            if (targetPlayer) {
                targetId = targetPlayer.id;
                targetName = targetPlayer.name;
            }
        }
        
        if (!targetId) {
            return message.reply('❌ Target tidak ditemukan atau sudah mati.');
        }
        
        const target = game.getPlayer(targetId);
        if (!target) {
            return message.reply('❌ Target tersebut tidak terdaftar dalam game.');
        }
        
        if (!target.isAlive) {
            return message.reply('❌ Target sudah mati.');
        }
        
        // Check if trying to protect the same person twice in a row
        if (player.roleData && player.roleData.lastProtected === targetId) {
            return message.reply('❌ Anda tidak dapat melindungi orang yang sama dua malam berturut-turut.');
        }
        
        try {
            const result = await player.role.nightAction(game, targetId);
            
            if (result.success) {
                const embed = {
                    color: 0x2ecc71,
                    title: '🛡️ Perlindungan Aktif',
                    description: `Anda telah melindungi **${targetName}** malam ini.`,
                    fields: [
                        {
                            name: 'Status',
                            value: 'Target akan terlindungi dari serangan Werewolf',
                            inline: false
                        },
                        {
                            name: 'Catatan',
                            value: 'Anda tidak dapat melindungi orang yang sama dua malam berturut-turut',
                            inline: false
                        }
                    ],
                    footer: {
                        text: 'Pesan ini hanya terlihat oleh Anda'
                    }
                };
                
                try {
                    await message.author.send({ embeds: [embed] });
                    message.react('🛡️');
                } catch (dmError) {
                    message.reply({ embeds: [embed], ephemeral: true });
                }
                
                // Store the protected target for next night restriction
                if (!player.roleData) player.roleData = {};
                player.roleData.lastProtected = targetId;
                
            } else {
                message.reply(`❌ ${result.message}`);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    }
};