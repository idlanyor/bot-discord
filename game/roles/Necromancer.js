const BaseRole = require('./BaseRole');

class Necromancer extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Necromancer';
        this.team = 'village';
        this.description = 'Dapat berbicara dengan pemain yang sudah mati dan mendapatkan informasi';
        this.abilities = ['night'];
        this.winCondition = 'Eliminasi semua werewolf';
        this.communications = [];
    }

    async nightAction(game, target) {
        if (!target || target.isAlive) {
            return { success: false, message: 'Target harus pemain yang sudah mati' };
        }

        // Necromancer dapat mengetahui peran pemain mati dan siapa yang membunuhnya
        const communication = {
            target: target,
            role: target.role.name,
            deathCause: target.deathCause,
            night: game.currentNight,
            lastVote: target.lastVote // Siapa yang di-vote terakhir kali
        };

        this.communications.push(communication);

        let message = `Arwah ${target.user.username} berbisik: "Aku adalah ${target.role.name}, mati karena ${target.deathCause}"`;
        
        if (target.lastVote) {
            message += ` "Vote terakhirku untuk ${target.lastVote.user.username}"`;
        }

        return {
            success: true,
            message: message,
            communication: communication
        };
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Necromancer;