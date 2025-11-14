module.exports = {
    name: 'lihat',
    aliases: ['see', 'check', 'periksa'],
    description: 'Kemampuan Seer untuk melihat peran pemain lain',
    usage: 'ww lihat @pemain atau ww lihat [nama pemain]',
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
        
        if (player.role.name !== 'seer') {
            return message.reply('❌ Hanya Seer yang dapat menggunakan perintah ini.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan target. Contoh: `ww lihat @pemain`');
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
        
        if (targetId === message.author.id) {
            return message.reply('❌ Anda tidak dapat melihat peran diri sendiri.');
        }
        
        try {
            const result = await player.role.nightAction(game, targetId);
            
            if (result.success) {
                const roleInfo = this.getRoleInfo(target.role.name);
                
                const embed = {
                    color: 0x9b59b6,
                    title: '🔮 Visi Seer',
                    description: `Anda telah melihat **${targetName}**`,
                    fields: [
                        {
                            name: 'Peran Target',
                            value: `${roleInfo.emoji} **${roleInfo.displayName}**`,
                            inline: true
                        },
                        {
                            name: 'Tim',
                            value: roleInfo.team,
                            inline: true
                        },
                        {
                            name: 'Deskripsi',
                            value: roleInfo.description,
                            inline: false
                        }
                    ],
                    footer: {
                        text: 'Informasi ini hanya terlihat oleh Anda'
                    }
                };
                
                try {
                    await message.author.send({ embeds: [embed] });
                    message.react('🔮');
                } catch (dmError) {
                    message.reply({ embeds: [embed], ephemeral: true });
                }
                
            } else {
                message.reply(`❌ ${result.message}`);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    },
    
    getRoleInfo(roleName) {
        const roleInfos = {
            'warga': {
                emoji: '👨‍🌾',
                displayName: 'Warga',
                team: '🟢 Tim Warga',
                description: 'Warga biasa yang ingin mengalahkan semua Werewolf'
            },
            'werewolf': {
                emoji: '🐺',
                displayName: 'Werewolf',
                team: '🔴 Tim Werewolf',
                description: 'Werewolf yang ingin membunuh semua Warga'
            },
            'alpha': {
                emoji: '🐺👑',
                displayName: 'Alpha Werewolf',
                team: '🔴 Tim Werewolf',
                description: 'Pemimpin Werewolf dengan kekuatan khusus'
            },
            'seer': {
                emoji: '🔮',
                displayName: 'Seer',
                team: '🟢 Tim Warga',
                description: 'Dapat melihat peran pemain lain di malam hari'
            },
            'guardian': {
                emoji: '🛡️',
                displayName: 'Guardian',
                team: '🟢 Tim Warga',
                description: 'Dapat melindungi satu pemain setiap malam'
            },
            'witch': {
                emoji: '🧙‍♀️',
                displayName: 'Witch',
                team: '🟢 Tim Warga',
                description: 'Memiliki ramuan penyembuh dan racun'
            },
            'hunter': {
                emoji: '🏹',
                displayName: 'Hunter',
                team: '🟢 Tim Warga',
                description: 'Dapat membunuh satu pemain saat mati'
            },
            'sorcerer': {
                emoji: '🔮🌙',
                displayName: 'Sorcerer',
                team: '🔴 Tim Werewolf',
                description: 'Werewolf yang dapat melihat peran seperti Seer'
            },
            'tanner': {
                emoji: '🎭',
                displayName: 'Tanner',
                team: '🟡 Tim Sendiri',
                description: 'Menang jika berhasil di-vote keluar'
            },
            'necromancer': {
                emoji: '💀',
                displayName: 'Necromancer',
                team: '🟢 Tim Warga',
                description: 'Dapat berbicara dengan pemain yang mati'
            }
        };
        
        return roleInfos[roleName] || {
            emoji: '❓',
            displayName: 'Unknown',
            team: '❓ Unknown',
            description: 'Peran tidak diketahui'
        };
    }
};