const BaseRole = require('./BaseRole');

class Seer extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Seer';
        this.team = 'village';
        this.description = 'Dapat melihat peran pemain lain setiap malam';
        this.abilities = ['night'];
        this.winCondition = 'Eliminasi semua werewolf';
        this.investigations = [];
    }

    async nightAction(game, target) {
        if (!target || !target.isAlive || target === this.player) {
            return { success: false, message: 'Target tidak valid' };
        }

        const investigation = {
            target: target,
            role: target.role.name,
            team: target.role.team,
            night: game.currentNight
        };

        this.investigations.push(investigation);

        return {
            success: true,
            message: `${target.user.username} adalah ${target.role.name}`,
            investigation: investigation
        };
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Seer;