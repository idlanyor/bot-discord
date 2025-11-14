const BaseRole = require('./BaseRole');

class Witch extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Witch';
        this.team = 'village';
        this.description = 'Memiliki ramuan penyembuh dan racun yang dapat digunakan sekali selama permainan';
        this.abilities = ['night'];
        this.winCondition = 'Eliminasi semua werewolf';
        this.hasHealPotion = true;
        this.hasPoisonPotion = true;
        this.usedPotions = [];
    }

    async nightAction(game, target, action = 'heal') {
        if (action === 'heal' && this.hasHealPotion) {
            return await this.healTarget(game, target);
        } else if (action === 'poison' && this.hasPoisonPotion) {
            return await this.poisonTarget(game, target);
        }
        
        return { success: false, message: 'Ramuan tidak tersedia atau aksi tidak valid' };
    }

    async healTarget(game, target) {
        if (!target || target === this.player) {
            return { success: false, message: 'Target tidak valid untuk penyembuhan' };
        }

        // Cek apakah target akan mati malam ini
        const werewolfAttack = game.nightActions.find(action => 
            action.type === 'kill' && action.target === target
        );

        if (!werewolfAttack) {
            return { success: false, message: 'Target tidak dalam bahaya malam ini' };
        }

        this.hasHealPotion = false;
        this.usedPotions.push({ type: 'heal', target: target, night: game.currentNight });

        // Batalkan serangan werewolf
        const attackIndex = game.nightActions.indexOf(werewolfAttack);
        game.nightActions.splice(attackIndex, 1);

        return {
            success: true,
            message: `${target.user.username} diselamatkan oleh ramuan penyembuh Witch`,
            healed: target
        };
    }

    async poisonTarget(game, target) {
        if (!target || !target.isAlive || target === this.player) {
            return { success: false, message: 'Target tidak valid untuk racun' };
        }

        this.hasPoisonPotion = false;
        this.usedPotions.push({ type: 'poison', target: target, night: game.currentNight });

        target.isAlive = false;
        target.deathCause = 'Diracun oleh Witch';

        return {
            success: true,
            message: `${target.user.username} telah diracun oleh Witch`,
            poisoned: target
        };
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Witch;