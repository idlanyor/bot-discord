module.exports = {
    name: 'hidupkan',
    aliases: ['revive', 'resurrect', 'bangkit'],
    description: 'Kemampuan Necromancer untuk menghidupkan satu pemain yang mati',
    usage: 'ww hidupkan @pemain atau ww hidupkan [nama pemain]',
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
            return message.reply('❌ Necromancer hanya dapat menghidupkan pemain di malam hari.');
        }
        
        const player = game.getPlayer(message.author.id);
        if (!player) {
            return message.reply('❌ Anda tidak terdaftar dalam game ini.');
        }
        
        if (!player.isAlive) {
            return message.reply('❌ Anda sudah mati dan tidak dapat menggunakan kemampuan.');
        }
        
        if (player.role.name !== 'necromancer') {
            return message.reply('❌ Hanya Necromancer yang dapat menggunakan perintah ini.');
        }
        
        // Check if necromancer has already used ability
        if (player.role.hasUsedAbility) {
            return message.reply('❌ Anda sudah menggunakan kemampuan Necromancer. Kemampuan ini hanya dapat digunakan sekali per game.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan target untuk dihidupkan. Contoh: `ww hidupkan @pemain`');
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
                player.name.toLowerCase().includes(searchName) && !player.isAlive
            );
            
            if (targetPlayer) {
                targetId = targetPlayer.id;
                targetName = targetPlayer.name;
            }
        }
        
        if (!targetId) {
            return message.reply('❌ Target tidak ditemukan atau masih hidup.');
        }
        
        const target = game.getPlayer(targetId);
        if (!target) {
            return message.reply('❌ Target tersebut tidak terdaftar dalam game.');
        }
        
        if (target.isAlive) {
            return message.reply('❌ Target masih hidup. Necromancer hanya dapat menghidupkan pemain yang sudah mati.');
        }
        
        if (targetId === message.author.id) {
            return message.reply('❌ Necromancer tidak dapat menghidupkan diri sendiri.');
        }
        
        try {
            // Execute necromancer ability
            target.isAlive = true;
            target.deathCause = null;
            
            // Mark necromancer ability as used
            player.role.hasUsedAbility = true;
            
            // Add to night actions
            if (!game.nightActions) {
                game.nightActions = {};
            }
            game.nightActions.necromancer = {
                playerId: message.author.id,
                targetId: targetId,
                action: 'revive'
            };
            
            const embed = {
                color: 0x800080,
                title: '💀✨ Necromancer Menghidupkan!',
                description: `Anda telah menghidupkan **${targetName}**!`,
                fields: [
                    {
                        name: '🎯 Target',
                        value: targetName,
                        inline: true
                    },
                    {
                        name: '⚡ Status',
                        value: 'Berhasil dihidupkan',
                        inline: true
                    },
                    {
                        name: '🔮 Kemampuan',
                        value: 'Sudah digunakan (1x per game)',
                        inline: true
                    }
                ],
                footer: {
                    text: 'Target akan kembali hidup saat pagi hari'
                }
            };
            
            await message.reply({ embeds: [embed] });
            
            // Notify other necromancers if any
            const otherNecromancers = Array.from(game.players.values()).filter(p => 
                p.role.name === 'necromancer' && p.isAlive && p.id !== message.author.id
            );
            
            for (const necromancer of otherNecromancers) {
                try {
                    const user = await message.client.users.fetch(necromancer.id);
                    await user.send(`💀 **${player.name}** (Necromancer) telah menghidupkan **${targetName}**.`);
                } catch (error) {
                    console.log(`Could not send DM to necromancer ${necromancer.id}`);
                }
            }
            
            // Check if all night actions are complete
            game.checkNightActionsComplete();
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    }
};