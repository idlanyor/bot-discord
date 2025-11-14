const BaseRole = require('./BaseRole');

class Werewolf extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Werewolf';
        this.team = 'werewolf';
        this.description = 'Werewolf yang dapat membunuh warga di malam hari';
        this.abilities = ['night'];
        this.isEvil = true;
        this.winCondition = 'Jumlah werewolf >= jumlah warga';
    }

    async nightAction(game, target) {
        if (!target || !target.isAlive || target.role.team === 'werewolf') {
            return { success: false, message: 'Target tidak valid' };
        }

        // Cek apakah ada Guardian yang melindungi target
        const guardianProtection = game.nightActions.find(action => 
            action.type === 'protect' && action.target === target
        );

        if (guardianProtection) {
            return { 
                success: true, 
                message: `${target.user.username} diselamatkan oleh Guardian!`,
                protected: true
            };
        }

        target.isAlive = false;
        target.deathCause = 'Dibunuh werewolf';
        
        return { 
            success: true, 
            message: `${target.user.username} telah dibunuh oleh werewolf`,
            killed: target
        };
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        const aliveVillagers = alivePlayers.filter(p => p.role.team === 'village');
        
        return aliveWerewolves.length >= aliveVillagers.length;
    }
}

module.exports = Werewolf;