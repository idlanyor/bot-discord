const Werewolf = require('./Werewolf');

class Alpha extends Werewolf {
    constructor(player) {
        super(player);
        this.name = 'Alpha Werewolf';
        this.description = 'Pemimpin werewolf dengan kemampuan khusus untuk mengubah warga menjadi werewolf';
        this.abilities = ['night'];
        this.canConvert = true;
        this.hasConverted = false;
    }

    async nightAction(game, target, action = 'kill') {
        if (action === 'convert' && !this.hasConverted) {
            return await this.convertTarget(game, target);
        }
        return await super.nightAction(game, target);
    }

    async convertTarget(game, target) {
        if (!target || !target.isAlive || target.role.team === 'werewolf') {
            return { success: false, message: 'Target tidak valid untuk konversi' };
        }

        // Ubah peran target menjadi werewolf
        const WerewolfRole = require('./Werewolf');
        target.role = new WerewolfRole(target);
        this.hasConverted = true;

        return {
            success: true,
            message: `${target.user.username} telah diubah menjadi werewolf oleh Alpha!`,
            converted: target
        };
    }
}

module.exports = Alpha;