const BaseRole = require('./BaseRole');

class Warga extends BaseRole {
    constructor(player) {
        super(player);
        this.name = 'Warga';
        this.team = 'village';
        this.description = 'Warga biasa yang harus membantu mengidentifikasi dan mengeliminasi werewolf. Mereka dapat menggunakan kemampuan "vote" untuk memilih siapa yang akan dibunuh.';
        this.abilities = ['vote'];
        this.winCondition = 'Eliminasi semua werewolf';
    }

    checkWinCondition(game) {
        const alivePlayers = game.players.filter(p => p.isAlive);
        const aliveWerewolves = alivePlayers.filter(p => p.role.team === 'werewolf');
        return aliveWerewolves.length === 0;
    }
}

module.exports = Warga;