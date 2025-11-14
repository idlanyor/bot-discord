module.exports = {
    name: 'tembak',
    aliases: ['shoot', 'kill', 'bunuh'],
    description: 'Kemampuan Hunter untuk menembak satu pemain setelah mati',
    usage: 'ww tembak @pemain atau ww tembak [nama pemain]',
    cooldown: 2,
    async execute(message, args, gameManager) {
        const game = gameManager.getGame(message.guild.id);
        
        if (!game) {
            return message.reply('❌ Tidak ada game yang sedang berlangsung.');
        }
        
        if (game.status !== 'playing') {
            return message.reply('❌ Game belum dimulai atau sudah berakhir.');
        }
        
        const player = game.getPlayer(message.author.id);
        if (!player) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        // Check if player is dead hunter with shot available
        if (player.isAlive) {
            return message.reply('❌ Hunter hanya dapat menembak setelah mati.');
        }
        
        if (player.role.name !== 'hunter') {
            return message.reply('❌ Hanya Hunter yang dapat menggunakan perintah ini.');
        }
        
        // Check if hunter shot is available
        if (!game.hunterShot || game.hunterShot.hunterId !== message.author.id || !game.hunterShot.canShoot) {
            return message.reply('❌ Anda sudah menggunakan tembakan Hunter atau tidak memiliki kesempatan menembak.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan target. Contoh: `ww tembak @pemain`');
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
            return message.reply('❌ Anda tidak dapat menembak diri sendiri.');
        }
        
        try {
            // Execute hunter shot
            target.isAlive = false;
            target.deathCause = 'Ditembak Hunter';
            
            // Mark hunter shot as used
            game.hunterShot.canShoot = false;
            
            const embed = {
                color: 0x8b4513,
                title: '🏹 Hunter Menembak!',
                description: `**${player.name}** (Hunter) telah menembak **${targetName}**!`,
                fields: [
                    {
                        name: '💀 Target Tereliminasi',
                        value: targetName,
                        inline: true
                    },
                    {
                        name: '🎯 Penyebab Kematian',
                        value: 'Ditembak Hunter',
                        inline: true
                    }
                ],
                footer: {
                    text: 'Hunter telah menggunakan tembakan terakhirnya'
                }
            };
            
            // Reveal target's role
            const roleInfo = game.getRoleDisplayInfo(target.role.name);
            embed.fields.push({
                name: '🎭 Peran Target',
                value: `${roleInfo.emoji} ${roleInfo.displayName}`,
                inline: true
            });
            
            await message.channel.send({ embeds: [embed] });
            
            // Check if target was also a hunter (chain reaction)
            if (target.role.name === 'hunter') {
                game.hunterShot = {
                    hunterId: target.id,
                    canShoot: true
                };
                
                await message.channel.send(`🏹 **${targetName}** juga seorang Hunter! Dia dapat menembak balik sebelum mati!`);
            }
            
            // Check win conditions
            const gameEnd = game.checkGameEnd();
            if (gameEnd) {
                setTimeout(async () => {
                    await game.endGame(gameEnd.winner, gameEnd.reason);
                }, 3000);
                return;
            }
            
            // If this happened during day phase, continue to night
            if (game.phase === 'voting' || game.phase === 'discussion') {
                setTimeout(() => {
                    game.startNightPhase();
                }, 5000);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    }
};