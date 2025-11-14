module.exports = {
    name: 'obat',
    aliases: ['heal', 'sembuh', 'potion'],
    description: 'Kemampuan Witch untuk menggunakan ramuan penyembuh atau racun',
    usage: 'ww obat heal @pemain atau ww obat poison @pemain',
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
        
        if (player.role.name !== 'witch') {
            return message.reply('❌ Hanya Witch yang dapat menggunakan perintah ini.');
        }
        
        if (args.length < 2) {
            return message.reply('❌ Format: `ww obat heal @pemain` atau `ww obat poison @pemain`');
        }
        
        const action = args[0].toLowerCase();
        if (!['heal', 'sembuh', 'poison', 'racun'].includes(action)) {
            return message.reply('❌ Aksi harus "heal/sembuh" atau "poison/racun"');
        }
        
        const isHeal = ['heal', 'sembuh'].includes(action);
        
        // Initialize roleData if not exists
        if (!player.roleData) {
            player.roleData = {
                hasHealPotion: true,
                hasPoisonPotion: true
            };
        }
        
        // Check if potion is available
        if (isHeal && !player.roleData.hasHealPotion) {
            return message.reply('❌ Anda sudah menggunakan ramuan penyembuh.');
        }
        
        if (!isHeal && !player.roleData.hasPoisonPotion) {
            return message.reply('❌ Anda sudah menggunakan ramuan racun.');
        }
        
        // Parse target
        let targetId = null;
        let targetName = null;
        
        const mention = message.mentions.users.first();
        if (mention) {
            targetId = mention.id;
            targetName = mention.username;
        } else {
            const searchName = args.slice(1).join(' ').toLowerCase();
            let targetPlayer;
            
            if (isHeal) {
                // For heal, can target dead players (who died tonight)
                targetPlayer = Array.from(game.players.values()).find(player => 
                    player.name.toLowerCase().includes(searchName)
                );
            } else {
                // For poison, can only target alive players
                targetPlayer = Array.from(game.players.values()).find(player => 
                    player.name.toLowerCase().includes(searchName) && player.isAlive
                );
            }
            
            if (targetPlayer) {
                targetId = targetPlayer.id;
                targetName = targetPlayer.name;
            }
        }
        
        if (!targetId) {
            return message.reply('❌ Target tidak ditemukan.');
        }
        
        const target = game.getPlayer(targetId);
        if (!target) {
            return message.reply('❌ Target tersebut tidak terdaftar dalam game.');
        }
        
        if (isHeal) {
            // Heal potion - can revive someone who died tonight
            if (target.isAlive) {
                return message.reply('❌ Target masih hidup, tidak perlu disembuhkan.');
            }
            
            // Check if target died tonight (can only heal recent deaths)
            if (!game.nightDeaths || !game.nightDeaths.includes(targetId)) {
                return message.reply('❌ Anda hanya dapat menyembuhkan pemain yang mati malam ini.');
            }
        } else {
            // Poison potion - can only target alive players
            if (!target.isAlive) {
                return message.reply('❌ Target sudah mati.');
            }
            
            if (targetId === message.author.id) {
                return message.reply('❌ Anda tidak dapat meracuni diri sendiri.');
            }
        }
        
        try {
            // Use the witch's ability
            const result = await player.role.nightAction(game, targetId, { action: isHeal ? 'heal' : 'poison' });
            
            if (result.success) {
                // Mark potion as used
                if (isHeal) {
                    player.roleData.hasHealPotion = false;
                } else {
                    player.roleData.hasPoisonPotion = false;
                }
                
                const embed = {
                    color: isHeal ? 0x2ecc71 : 0x8b0000,
                    title: isHeal ? '🧪 Ramuan Penyembuh Digunakan' : '☠️ Ramuan Racun Digunakan',
                    description: `Anda telah menggunakan ramuan ${isHeal ? 'penyembuh' : 'racun'} pada **${targetName}**.`,
                    fields: [
                        {
                            name: 'Status',
                            value: isHeal ? 
                                'Target akan dihidupkan kembali jika mati malam ini' : 
                                'Target akan mati karena racun',
                            inline: false
                        },
                        {
                            name: 'Ramuan Tersisa',
                            value: `Penyembuh: ${player.roleData.hasHealPotion ? '✅' : '❌'}\nRacun: ${player.roleData.hasPoisonPotion ? '✅' : '❌'}`,
                            inline: false
                        }
                    ],
                    footer: {
                        text: 'Pesan ini hanya terlihat oleh Anda'
                    }
                };
                
                try {
                    await message.author.send({ embeds: [embed] });
                    message.react(isHeal ? '🧪' : '☠️');
                } catch (dmError) {
                    message.reply({ embeds: [embed], ephemeral: true });
                }
                
            } else {
                message.reply(`❌ ${result.message}`);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    }
};