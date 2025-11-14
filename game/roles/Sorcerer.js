const BaseRole = require('./BaseRole');

class Sorcerer extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Sorcerer';
        this.team = 'werewolf';
        this.description = 'Penyihir jahat yang dapat melihat peran pemain seperti Seer, namun berada di tim werewolf';
        this.abilities = ['night'];
        this.isEvil = true;
        this.winCondition = 'Jumlah werewolf >= jumlah warga';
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
        const aliveVillagers = alivePlayers.filter(p => p.role.team === 'village');
        
        return aliveWerewolves.length >= aliveVillagers.length;
    }
}

module.exports = Sorcerer;