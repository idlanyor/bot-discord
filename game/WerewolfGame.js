const Player = require('./Player');
const RoleManager = require('./RoleManager');
const { errorHandler, logger } = require('../utils/ErrorHandler');
const ImageGenerator = require('../utils/ImageGenerator');

class WerewolfGame {
    constructor(guild, channel) {
        this.guild = guild;
        this.channel = channel;
        this.players = [];
        this.status = 'waiting'; // waiting, starting, playing, ended
        this.currentPhase = 'lobby'; // lobby, morning, discussion, voting, night
        this.currentDay = 0;
        this.currentNight = 0;
        this.nightActions = [];
        this.votes = new Map();
        this.roleManager = new RoleManager();
        this.imageGenerator = new ImageGenerator();
        this.gameSettings = {
            minPlayers: 5,
            maxPlayers: 15,
            discussionTime: 300000, // 5 menit
            votingTime: 120000, // 2 menit
            nightTime: 60000 // 1 menit
        };
        this.phaseTimer = null;
        this.gameHistory = [];
        this.winner = null;
    }

    // Menambah pemain ke game
    addPlayer(user) {
        if (this.status !== 'waiting') {
            throw new Error('Game sudah dimulai');
        }

        if (this.players.length >= this.gameSettings.maxPlayers) {
            throw new Error('Game sudah penuh');
        }

        if (this.players.find(p => p.user.id === user.id)) {
            throw new Error('Pemain sudah bergabung');
        }

        const player = new Player(user, this);
        this.players.push(player);
        logger.info(`Pemain ${user.username} bergabung ke game di ${this.guild.name}`);
        
        return player;
    }

    // Menghapus pemain dari game
    removePlayer(userId) {
        const playerIndex = this.players.findIndex(p => p.user.id === userId);
        if (playerIndex === -1) {
            throw new Error('Pemain tidak ditemukan');
        }

        this.players.splice(playerIndex, 1);
        logger.info(`Pemain ${userId} keluar dari game di ${this.guild.name}`);
    }

    // Memulai game
    async startGame() {
        if (this.status !== 'waiting') {
            throw new Error('Game sudah dimulai');
        }

        if (this.players.length < this.gameSettings.minPlayers) {
            throw new Error(`Minimal ${this.gameSettings.minPlayers} pemain diperlukan`);
        }

        this.status = 'starting';
        
        // Distribusi peran
        this.roleManager.distributeRoles(this.players);
        
        // Kirim peran ke setiap pemain
        await this.sendRolesToPlayers();
        
        this.status = 'playing';
        this.currentDay = 1;
        
        // Mulai fase pagi pertama
        await this.startMorningPhase();
        
        logger.info(`Game dimulai di ${this.guild.name} dengan ${this.players.length} pemain`);
    }

    // Kirim peran ke pemain melalui DM
    async sendRolesToPlayers() {
        for (const player of this.players) {
            try {
                const roleInfo = player.role.getRoleInfo();
                const embed = {
                    color: 0x0099ff,
                    title: '🎭 Peran Anda',
                    description: `**${roleInfo.name}**\n${roleInfo.description}`,
                    fields: [
                        {
                            name: 'Tim',
                            value: roleInfo.team,
                            inline: true
                        },
                        {
                            name: 'Kondisi Menang',
                            value: roleInfo.winCondition,
                            inline: true
                        }
                    ],
                    footer: {
                        text: 'Jaga kerahasiaan peran Anda!'
                    }
                };

                await player.user.send({ embeds: [embed] });
            } catch (error) {
                errorHandler.logDiscordError(error, 'send_role_dm');
                // Try to notify in channel if DM fails
                try {
                    await this.channel.send(`⚠️ ${player.user.username}, saya tidak dapat mengirim pesan pribadi kepada Anda. Pastikan DM terbuka.`);
                } catch (channelError) {
                    errorHandler.logDiscordError(channelError, 'send_role_notification');
                }
            }
        }
    }

    // Fase Pagi
    async startMorningPhase() {
        this.currentPhase = 'morning';
        this.clearPhaseTimer();
        
        let morningMessage = `🌅 **PAGI HARI ${this.currentDay}**\n\n`;
        
        // Proses hasil malam sebelumnya
        if (this.currentDay > 1) {
            const nightResults = await this.processNightResults();
            morningMessage += nightResults + '\n\n';
        }
        
        // Tampilkan pemain yang masih hidup
        const alivePlayers = this.players.filter(p => p.isAlive);
        morningMessage += `**Pemain yang masih hidup (${alivePlayers.length}):**\n`;
        morningMessage += alivePlayers.map(p => `• ${p.user.username}`).join('\n');
        
        await this.channel.send(morningMessage);
        
        // Cek kondisi kemenangan
        const gameEnd = this.checkGameEnd();
        if (gameEnd) {
            await this.endGame(gameEnd.winner, gameEnd.reason);
            return;
        }
        
        // Lanjut ke fase diskusi setelah 10 detik
        this.phaseTimer = setTimeout(() => {
            this.startDiscussionPhase();
        }, 10000);
    }

    // Fase Diskusi
    async startDiscussionPhase() {
        this.currentPhase = 'discussion';
        this.clearPhaseTimer();
        
        const discussionMessage = `💬 **FASE DISKUSI**\n\n` +
            `Diskusikan siapa yang mencurigakan!\n` +
            `Waktu diskusi: ${this.gameSettings.discussionTime / 1000} detik`;
        
        await this.channel.send(discussionMessage);
        
        // Timer untuk fase voting
        this.phaseTimer = setTimeout(() => {
            this.startVotingPhase();
        }, this.gameSettings.discussionTime);
    }

    // Fase Voting
    async startVotingPhase() {
        this.currentPhase = 'voting';
        this.clearPhaseTimer();
        this.votes.clear();
        
        const alivePlayers = this.players.filter(p => p.isAlive);
        const votingMessage = `🗳️ **FASE VOTING**\n\n` +
            `Pilih siapa yang akan dieliminasi!\n` +
            `Gunakan perintah: \`ww vote @username\`\n` +
            `Waktu voting: ${this.gameSettings.votingTime / 1000} detik\n\n` +
            `**Pemain yang dapat dipilih:**\n` +
            alivePlayers.map(p => `• ${p.user.username}`).join('\n');
        
        await this.channel.send(votingMessage);
        
        // Timer untuk mengakhiri voting
        this.phaseTimer = setTimeout(() => {
            this.processVotingResults();
        }, this.gameSettings.votingTime);
    }

    // Proses hasil voting
    async processVotingResults() {
        const voteCount = new Map();
        const alivePlayers = Array.from(this.players.values()).filter(p => p.isAlive);
        
        // Hitung suara - votes adalah Map dengan key userId dan value targetId
        for (const [voterId, targetId] of this.votes) {
            const voter = this.getPlayer(voterId);
            const target = this.getPlayer(targetId);
            
            if (voter && target && voter.isAlive && target.isAlive) {
                voteCount.set(targetId, (voteCount.get(targetId) || 0) + 1);
            }
        }
        
        // Tentukan yang dieliminasi terlebih dahulu
        let eliminatedPlayer = null;
        if (voteCount.size > 0) {
            const maxVotes = Math.max(...voteCount.values());
            const sortedVotes = Array.from(voteCount.entries())
                .map(([targetId, votes]) => [this.getPlayer(targetId), votes])
                .filter(([player]) => player !== null)
                .sort((a, b) => b[1] - a[1]);
            
            const candidates = sortedVotes.filter(([, votes]) => votes === maxVotes);
            if (candidates.length === 1) {
                eliminatedPlayer = candidates[0][0];
            }
        }
        
        // Send voting results image
        await this.sendVotingResultsImage(eliminatedPlayer);
        
        let resultMessage = `📊 **HASIL VOTING HARI ${this.day}**\n\n`;
        
        // Tampilkan siapa yang vote siapa
        if (this.votes.size > 0) {
            resultMessage += `**Detail Voting:**\n`;
            for (const [voterId, targetId] of this.votes) {
                const voter = this.getPlayer(voterId);
                const target = this.getPlayer(targetId);
                if (voter && target) {
                    resultMessage += `• ${voter.name} → ${target.name}\n`;
                }
            }
            resultMessage += `\n`;
        }
        
        if (voteCount.size === 0) {
            resultMessage += `❌ Tidak ada yang divote. Tidak ada yang dieliminasi.`;
        } else {
            // Tampilkan hasil voting
            const sortedVotes = Array.from(voteCount.entries())
                .map(([targetId, votes]) => [this.getPlayer(targetId), votes])
                .filter(([player]) => player !== null)
                .sort((a, b) => b[1] - a[1]);
            
            resultMessage += `**Hasil Perhitungan Suara:**\n`;
            for (const [player, votes] of sortedVotes) {
                resultMessage += `• ${player.name}: ${votes} suara\n`;
            }
            
            // Tentukan yang dieliminasi
            const maxVotes = Math.max(...voteCount.values());
            const candidates = sortedVotes.filter(([, votes]) => votes === maxVotes);
            
            if (candidates.length === 1) {
                const eliminated = candidates[0][0];
                eliminated.isAlive = false;
                eliminated.deathCause = 'Divote keluar';
                
                resultMessage += `\n💀 **${eliminated.name}** telah dieliminasi dengan ${maxVotes} suara!`;
                
                // Reveal role of eliminated player
                const roleInfo = this.getRoleDisplayInfo(eliminated.role.name);
                resultMessage += `\n${roleInfo.emoji} **${eliminated.name}** adalah **${roleInfo.displayName}**!`;
                
                // Cek kemampuan pasif (seperti Tanner)
                if (eliminated.role.checkWinCondition && eliminated.role.checkWinCondition(this, 'voted_out')) {
                    await this.endGame('tanner', `🎭 **${eliminated.name} (Tanner) menang!** Tanner berhasil divote keluar!`);
                    return;
                }
                
                // Cek kemampuan Hunter
                if (eliminated.role.name === 'hunter') {
                    resultMessage += `\n🏹 **${eliminated.name} (Hunter)** dapat menembak satu pemain sebelum mati!`;
                    // Set flag untuk Hunter shot
                    this.hunterShot = {
                        hunterId: eliminated.id,
                        canShoot: true
                    };
                }
            } else {
                resultMessage += `\n🤝 **Seri!** ${candidates.length} pemain mendapat ${maxVotes} suara. Tidak ada yang dieliminasi.`;
            }
        }
        
        // Clear votes for next round
        this.votes.clear();
        
        await this.channel.send(resultMessage);
        
        // Cek kondisi kemenangan
        const gameEnd = this.checkGameEnd();
        if (gameEnd) {
            await this.endGame(gameEnd.winner, gameEnd.reason);
            return;
        }
        
        // Lanjut ke fase malam
        setTimeout(() => {
            this.startNightPhase();
        }, 5000);
    }

    // Fase Malam
    async startNightPhase() {
        this.currentPhase = 'night';
        this.currentNight++;
        this.clearPhaseTimer();
        this.nightActions = [];
        
        // Send night phase image
        await this.sendNightPhaseImage();
        
        const nightMessage = `🌙 **MALAM HARI ${this.currentNight}**\n\n` +
            `Semua pemain tertidur...\n` +
            `Peran dengan kemampuan malam, gunakan kemampuan Anda!\n` +
            `Waktu malam: ${this.gameSettings.nightTime / 1000} detik`;
        
        await this.channel.send(nightMessage);
        
        // Kirim instruksi ke pemain dengan kemampuan malam
        await this.sendNightInstructions();
        
        // Timer untuk mengakhiri malam
        this.phaseTimer = setTimeout(() => {
            this.currentDay++;
            this.startMorningPhase();
        }, this.gameSettings.nightTime);
    }

    // Kirim instruksi malam ke pemain
    async sendNightInstructions() {
        const nightRoles = this.players.filter(p => 
            p.isAlive && p.role.canUseAbility('night')
        );
        
        for (const player of nightRoles) {
            try {
                let instructions = `🌙 **MALAM HARI ${this.currentNight}**\n\n`;
                instructions += `Anda adalah **${player.role.name}**.\n`;
                instructions += `Gunakan perintah: \`ww ${this.getNightCommand(player.role.name)} @target\`\n\n`;
                
                const alivePlayers = this.players.filter(p => p.isAlive && p !== player);
                instructions += `**Target yang tersedia:**\n`;
                instructions += alivePlayers.map(p => `• ${p.user.username}`).join('\n');
                
                await player.user.send(instructions);
            } catch (error) {
                logger.error(`Gagal mengirim instruksi malam ke ${player.user.username}: ${error.message}`);
            }
        }
    }

    // Mendapatkan perintah malam berdasarkan peran
    getNightCommand(roleName) {
        const commands = {
            'Werewolf': 'bunuh',
            'Alpha Werewolf': 'bunuh', // atau 'ubah' untuk konversi
            'Guardian': 'lindungi',
            'Seer': 'lihat',
            'Sorcerer': 'lihat',
            'Witch': 'sembuh', // atau 'racun'
            'Necromancer': 'bicara'
        };
        
        return commands[roleName] || 'aksi';
    }

    // Proses hasil malam
    async processNightResults() {
        const deaths = [];
        
        // Proses semua aksi malam
        for (const action of this.nightActions) {
            if (action.type === 'kill' && !action.prevented) {
                deaths.push({
                    name: action.target.name,
                    role: action.target.role ? action.target.role.name : 'unknown',
                    cause: 'Dibunuh werewolf'
                });
                action.target.isAlive = false;
                action.target.deathCause = 'Dibunuh werewolf';
            }
        }
        
        // Prepare night results for image
        const nightResults = {
            deaths: deaths
        };
        
        // Send morning results image
        await this.sendMorningResultsImage(nightResults);
        
        // Tampilkan hasil
        let results = '';
        if (deaths.length === 0) {
            results = '🛡️ Tidak ada yang mati malam ini.';
        } else {
            results = '💀 **Korban malam ini:**\n';
            results += deaths.map(d => `• ${d.name} - ${d.cause}`).join('\n');
        }
        
        return results;
    }

    // Cek kondisi akhir game
    checkGameEnd() {
        const alivePlayers = this.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        const aliveVillagers = alivePlayers.filter(p => p.role.team === 'village');
        
        // Werewolf menang
        if (aliveWerewolves.length >= aliveVillagers.length && aliveWerewolves.length > 0) {
            return {
                winner: 'werewolf',
                reason: 'Werewolf berhasil menguasai desa!'
            };
        }
        
        // Village menang
        if (aliveWerewolves.length === 0) {
            return {
                winner: 'village',
                reason: 'Semua werewolf telah dieliminasi!'
            };
        }
        
        return null;
    }

    // Mengakhiri game
    async endGame(winner, reason) {
        this.status = 'ended';
        this.winner = winner;
        this.clearPhaseTimer();
        
        let endMessage = `🎉 **GAME BERAKHIR!**\n\n`;
        endMessage += `**${reason}**\n\n`;
        
        // Tampilkan semua peran
        endMessage += `**Peran Pemain:**\n`;
        for (const player of this.players) {
            const status = player.isAlive ? '✅' : '💀';
            endMessage += `${status} ${player.user.username} - ${player.role.name}\n`;
        }
        
        await this.channel.send(endMessage);
        
        logger.info(`Game berakhir di ${this.guild.name}. Pemenang: ${winner}`);
    }

    // Voting pemain
    vote(voter, target) {
        if (this.currentPhase !== 'voting') {
            throw new Error('Bukan fase voting');
        }
        
        if (!voter.isAlive) {
            throw new Error('Pemain mati tidak dapat vote');
        }
        
        if (!target.isAlive) {
            throw new Error('Tidak dapat vote pemain yang sudah mati');
        }
        
        this.votes.set(voter, target);
        voter.vote(target);
    }

    // Menggunakan kemampuan malam
    async useNightAbility(player, target, action) {
        if (this.currentPhase !== 'night') {
            throw new Error('Bukan fase malam');
        }
        
        if (!player.isAlive) {
            throw new Error('Pemain mati tidak dapat menggunakan kemampuan');
        }
        
        return await player.useAbility(target, action);
    }

    // Membersihkan timer fase
    clearPhaseTimer() {
        if (this.phaseTimer) {
            clearTimeout(this.phaseTimer);
            this.phaseTimer = null;
        }
    }

    getRoleDisplayInfo(roleName) {
        const roleInfos = {
            'warga': { emoji: '👨‍🌾', displayName: 'Warga' },
            'werewolf': { emoji: '🐺', displayName: 'Werewolf' },
            'alpha': { emoji: '🐺👑', displayName: 'Alpha Werewolf' },
            'seer': { emoji: '🔮', displayName: 'Seer' },
            'guardian': { emoji: '🛡️', displayName: 'Guardian' },
            'witch': { emoji: '🧙‍♀️', displayName: 'Witch' },
            'hunter': { emoji: '🏹', displayName: 'Hunter' },
            'sorcerer': { emoji: '🔮🌙', displayName: 'Sorcerer' },
            'tanner': { emoji: '🎭', displayName: 'Tanner' },
            'necromancer': { emoji: '💀', displayName: 'Necromancer' }
        };
        
        return roleInfos[roleName] || { emoji: '❓', displayName: 'Unknown' };
    }
    
    async sendGameStatusImage() {
        try {
            const imageBuffer = await this.imageGenerator.generateGameStatusImage(this);
            const attachment = { 
                attachment: imageBuffer, 
                name: 'game-status.png' 
            };
            await this.channel.send({ files: [attachment] });
        } catch (error) {
            errorHandler.logError(error, { type: 'image_generation', method: 'sendGameStatusImage', gameId: this.guild.id });
        }
    }
    
    async sendVotingResultsImage(eliminated = null) {
        try {
            const imageBuffer = await this.imageGenerator.generateVotingImage(this, this.votes, eliminated);
            const attachment = { 
                attachment: imageBuffer, 
                name: 'voting-results.png' 
            };
            await this.channel.send({ files: [attachment] });
        } catch (error) {
            errorHandler.logError(error, { type: 'image_generation', method: 'sendVotingResultsImage', gameId: this.guild.id });
        }
    }
    
    async sendNightPhaseImage() {
        try {
            const imageBuffer = await this.imageGenerator.generateNightImage(this);
            const attachment = { 
                attachment: imageBuffer, 
                name: 'night-phase.png' 
            };
            await this.channel.send({ files: [attachment] });
        } catch (error) {
            errorHandler.logError(error, { type: 'image_generation', method: 'sendNightPhaseImage', gameId: this.guild.id });
        }
    }
    
    async sendMorningResultsImage(nightResults) {
        try {
            const imageBuffer = await this.imageGenerator.generateMorningImage(this, nightResults);
            const attachment = { 
                attachment: imageBuffer, 
                name: 'morning-results.png' 
            };
            await this.channel.send({ files: [attachment] });
        } catch (error) {
            errorHandler.logError(error, { type: 'image_generation', method: 'sendMorningResultsImage', gameId: this.guild.id });
        }
    }
    
    getPlayer(userId) {
        return this.players.get(userId) || null;
    }
    
    hasPlayer(userId) {
        return this.players.some(player => player.user.id === userId);
    }

    // Mendapatkan informasi game
    getGameInfo() {
        return {
            guild: this.guild.name,
            status: this.status,
            phase: this.currentPhase,
            day: this.currentDay,
            night: this.currentNight,
            players: this.players.map(p => p.getInfo()),
            alivePlayers: this.players.filter(p => p.isAlive).length,
            winner: this.winner
        };
    }
}

module.exports = WerewolfGame;