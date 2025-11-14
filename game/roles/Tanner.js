const BaseRole = require('./BaseRole');

class Tanner extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Tanner';
        this.team = 'neutral';
        this.description = 'Peran netral yang menang jika berhasil di-vote keluar oleh warga';
        this.abilities = [];
        this.winCondition = 'Di-vote keluar oleh warga';
    }

    checkWinCondition(game) {
        // Tanner menang jika dia mati karena di-vote
        return !this.player.isAlive && this.player.deathCause === 'Divote keluar';
    }

    // Kemampuan pasif: jika Tanner di-vote keluar, dia menang
    passiveAbility(game, event) {
        if (event.type === 'voted_out' && event.target === this.player) {
            return {
                type: 'tanner_win',
                message: `${this.player.user.username} (Tanner) menang karena berhasil di-vote keluar!`
            };
        }
        return null;
    }
}

module.exports = Tanner;