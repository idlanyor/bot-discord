const BaseRole = require('./BaseRole');

class Hunter extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Hunter';
        this.team = 'village';
        this.description = 'Dapat menembak satu pemain ketika mati (kecuali jika mati karena di-vote)';
        this.abilities = ['death'];
        this.winCondition = 'Eliminasi semua werewolf';
        this.hasShot = true;
    }

    // Kemampuan yang dipanggil saat Hunter mati
    async deathAction(game, target) {
        if (!this.hasShot || this.player.deathCause === 'Divote keluar') {
            return { success: false, message: 'Hunter tidak dapat menembak' };
        }

        if (!target || !target.isAlive || target === this.player) {
            return { success: false, message: 'Target tidak valid' };
        }

        this.hasShot = false;
        target.isAlive = false;
        target.deathCause = 'Ditembak oleh Hunter';

        return {
            success: true,
            message: `Hunter menembak ${target.user.username} sebelum mati!`,
            shot: target
        };
    }

    // Kemampuan pasif: dapat menembak saat mati
    passiveAbility(game, event) {
        if (event.type === 'player_death' && event.target === this.player && 
            this.hasShot && this.player.deathCause !== 'Divote keluar') {
            return {
                type: 'hunter_revenge',
                message: `${this.player.user.username} (Hunter) dapat menembak satu pemain sebelum mati!`,
                canShoot: true
            };
        }
        return null;
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Hunter;