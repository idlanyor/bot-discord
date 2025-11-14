const logger = require('../utils/logger');

class RoleManager {
    constructor() {
        this.roles = {
            'warga': require('./roles/Warga'),
            'werewolf': require('./roles/Werewolf'),
            'alpha': require('./roles/Alpha'),
            'guardian': require('./roles/Guardian'),
            'seer': require('./roles/Seer'),
            'sorcerer': require('./roles/Sorcerer'),
            'tanner': require('./roles/Tanner'),
            'witch': require('./roles/Witch'),
            'hunter': require('./roles/Hunter'),
            'necromancer': require('./roles/Necromancer')
        };
    }

    // Mendapatkan kelas peran berdasarkan nama
    getRole(roleName) {
        return this.roles[roleName.toLowerCase()];
    }

    // Membuat instance peran baru
    createRole(roleName, player) {
        const RoleClass = this.getRole(roleName);
        if (!RoleClass) {
            throw new Error(`Peran ${roleName} tidak ditemukan`);
        }
        return new RoleClass(player);
    }

    // Mendapatkan daftar semua peran yang tersedia
    getAllRoles() {
        return Object.keys(this.roles);
    }

    // Mendapatkan distribusi peran berdasarkan jumlah pemain
    getRoleDistribution(playerCount) {
        const distributions = {
            5: ['werewolf', 'seer', 'warga', 'warga', 'warga'],
            6: ['werewolf', 'werewolf', 'seer', 'warga', 'warga', 'warga'],
            7: ['werewolf', 'werewolf', 'seer', 'guardian', 'warga', 'warga', 'warga'],
            8: ['werewolf', 'werewolf', 'seer', 'guardian', 'witch', 'warga', 'warga', 'warga'],
            9: ['werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'warga', 'warga', 'warga'],
            10: ['werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'warga', 'warga', 'warga'],
            11: ['werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'sorcerer', 'warga', 'warga', 'warga'],
            12: ['werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'sorcerer', 'necromancer', 'warga', 'warga', 'warga'],
            13: ['werewolf', 'werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'sorcerer', 'necromancer', 'warga', 'warga', 'warga'],
            14: ['werewolf', 'werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'sorcerer', 'necromancer', 'tanner', 'warga', 'warga', 'warga'],
            15: ['werewolf', 'werewolf', 'werewolf', 'alpha', 'seer', 'guardian', 'witch', 'hunter', 'sorcerer', 'necromancer', 'tanner', 'warga', 'warga', 'warga', 'warga']
        };

        return distributions[playerCount] || distributions[15];
    }

    // Mengacak dan mendistribusikan peran ke pemain
    distributeRoles(players) {
        const roles = this.getRoleDistribution(players.length);
        const shuffledRoles = this.shuffleArray([...roles]);
        
        players.forEach((player, index) => {
            const roleName = shuffledRoles[index];
            player.role = this.createRole(roleName, player);
            logger.info(`Pemain ${player.user.username} mendapat peran ${roleName}`);
        });
    }

    // Fungsi untuk mengacak array
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
}

module.exports = RoleManager;