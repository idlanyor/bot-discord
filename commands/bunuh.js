module.exports = {
    name: 'bunuh',
    aliases: ['kill', 'serang', 'attack'],
    description: 'Kemampuan malam untuk werewolf membunuh target',
    usage: 'ww bunuh @pemain atau ww bunuh [nama pemain]',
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
        
        // Check if player is werewolf or alpha
        if (!['werewolf', 'alpha'].includes(player.role.name)) {
            return message.reply('❌ Hanya Werewolf dan Alpha yang dapat menggunakan perintah ini.');
        }
        
        if (args.length === 0) {
            return message.reply('❌ Anda harus menentukan target. Contoh: `ww bunuh @pemain`');
        }
        
        // Parse target
        let targetId = null;
        let targetName = null;
        
        // Check if it's a mention
        const mention = message.mentions.users.first();
        if (mention) {
            targetId = mention.id;
            targetName = mention.username;
        } else {
            // Try to find by name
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
            return message.reply('❌ Target tidak ditemukan atau sudah mati. Pastikan nama pemain benar.');
        }
        
        const target = game.getPlayer(targetId);
        if (!target) {
            return message.reply('❌ Target tersebut tidak terdaftar dalam game.');
        }
        
        if (!target.isAlive) {
            return message.reply('❌ Target sudah mati.');
        }
        
        if (targetId === message.author.id) {
            return message.reply('❌ Anda tidak dapat membunuh diri sendiri.');
        }
        
        // Check if target is also werewolf (werewolves can't kill each other)
        if (['werewolf', 'alpha'].includes(target.role.name)) {
            return message.reply('❌ Werewolf tidak dapat membunuh sesama werewolf.');
        }
        
        try {
            // Use the role's night action
            const result = await player.role.nightAction(game, targetId);
            
            if (result.success) {
                const embed = {
                    color: 0x8b0000,
                    title: '🐺 Target Dipilih',
                    description: `Anda telah memilih **${targetName}** sebagai target malam ini.`,
                    fields: [
                        {
                            name: 'Status',
                            value: 'Target akan diproses saat fase malam berakhir',
                            inline: false
                        }
                    ],
                    footer: {
                        text: 'Pesan ini hanya terlihat oleh Anda'
                    }
                };
                
                // Send DM to the werewolf
                try {
                    await message.author.send({ embeds: [embed] });
                    message.react('🐺'); // React to show command was received
                } catch (dmError) {
                    // If DM fails, send ephemeral reply
                    message.reply({ embeds: [embed], ephemeral: true });
                }
                
                // Notify other werewolves about the choice
                const werewolves = Array.from(game.players.values()).filter(p => 
                    p.isAlive && ['werewolf', 'alpha'].includes(p.role.name) && p.id !== message.author.id
                );
                
                for (const werewolf of werewolves) {
                    try {
                        const member = await message.guild.members.fetch(werewolf.id);
                        await member.send(`🐺 **${player.name}** telah memilih **${targetName}** sebagai target malam ini.`);
                    } catch (error) {
                        // Ignore DM errors for other werewolves
                    }
                }
                
            } else {
                message.reply(`❌ ${result.message}`);
            }
            
        } catch (error) {
            message.reply(`❌ Gagal menggunakan kemampuan: ${error.message}`);
        }
    }
};