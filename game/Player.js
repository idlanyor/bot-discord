class Player {
    constructor(user, game) {
        this.user = user;
        this.game = game;
        this.role = null;
        this.isAlive = true;
        this.deathCause = null;
        this.votes = [];
        this.lastVote = null;
        this.roleData = {}; // Data spesifik untuk setiap peran
        this.joinedAt = new Date();
    }

    // Memberikan vote
    vote(target) {
        this.lastVote = target;
        this.votes.push({
            target: target,
            timestamp: new Date(),
            phase: this.game.currentPhase
        });
    }

    // Menggunakan kemampuan peran
    async useAbility(target, action) {
        if (!this.role || !this.isAlive) {
            return { success: false, message: 'Tidak dapat menggunakan kemampuan' };
        }

        const phase = this.game.currentPhase;
        if (phase === 'night' && this.role.canUseAbility('night')) {
            return await this.role.nightAction(this.game, target, action);
        } else if (phase === 'day' && this.role.canUseAbility('day')) {
            return await this.role.dayAction(this.game, target, action);
        }

        return { success: false, message: 'Kemampuan tidak dapat digunakan pada fase ini' };
    }

    // Mendapatkan informasi pemain
    getInfo(includeRole = false) {
        const info = {
            username: this.user.username,
            id: this.user.id,
            isAlive: this.isAlive,
            deathCause: this.deathCause,
            joinedAt: this.joinedAt
        };

        if (includeRole && this.role) {
            info.role = this.role.getRoleInfo();
        }

        return info;
    }

    // Cek apakah pemain dapat melakukan aksi
    canAct() {
        return this.isAlive && this.role;
    }
}

module.exports = Player;