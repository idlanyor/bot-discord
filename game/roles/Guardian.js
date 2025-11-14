const BaseRole = require('./BaseRole');

class Guardian extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Guardian';
        this.team = 'village';
        this.description = 'Dapat melindungi satu pemain dari serangan werewolf setiap malam';
        this.abilities = ['night'];
        this.winCondition = 'Eliminasi semua werewolf';
        this.lastProtected = null;
    }

    async nightAction(game, target) {
        if (!target || !target.isAlive) {
            return { success: false, message: 'Target tidak valid' };
        }

        if (this.lastProtected === target) {
            return { success: false, message: 'Tidak dapat melindungi pemain yang sama dua malam berturut-turut' };
        }

        this.lastProtected = target;
        
        // Tambahkan perlindungan ke daftar aksi malam
        game.nightActions.push({
            type: 'protect',
            source: this.player,
            target: target,
            role: 'guardian'
        });

        return {
            success: true,
            message: `${target.user.username} dilindungi oleh Guardian`,
            protected: target
        };
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Guardian;