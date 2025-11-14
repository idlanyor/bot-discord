class BaseRole {
    constructor(player) {
        this.player = player;
        this.name = 'base';
        this.team = 'neutral';
        this.description = 'Peran dasar';
        this.abilities = [];
        this.canVote = true;
        this.isEvil = false;
        this.winCondition = 'Bertahan hidup';
    }

    // Kemampuan yang dipanggil saat malam
    async nightAction(game, target = null) {
        // Override di kelas turunan
        return null;
    }

    // Kemampuan yang dipanggil saat siang
    async dayAction(game, target = null) {
        // Override di kelas turunan
        return null;
    }

    // Kemampuan pasif
    passiveAbility(game, event) {
        // Override di kelas turunan
        return null;
    }

    // Cek apakah peran dapat menggunakan kemampuan
    canUseAbility(phase) {
        return this.abilities.includes(phase);
    }

    // Mendapatkan informasi peran
    getRoleInfo() {
        return {
            name: this.name,
            team: this.team,
            description: this.description,
            abilities: this.abilities,
            winCondition: this.winCondition
        };
    }

    // Cek kondisi kemenangan
    checkWinCondition(game) {
        // Override di kelas turunan
        return false;
    }
}

module.exports = BaseRole;