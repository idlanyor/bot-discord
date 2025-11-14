const { createCanvas, loadImage, registerFont } = require('canvas');
const path = require('path');

class ImageGenerator {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.width = 800;
        this.height = 600;
    }

    initCanvas(width = 800, height = 600) {
        this.width = width;
        this.height = height;
        this.canvas = createCanvas(width, height);
        this.ctx = this.canvas.getContext('2d');
        return this.canvas;
    }

    // Generate game status image
    async generateGameStatusImage(game) {
        this.initCanvas(900, 700);
        const ctx = this.ctx;

        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#2c3e50');
        gradient.addColorStop(1, '#34495e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Title
        ctx.fillStyle = '#ecf0f1';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🐺 Werewolf Game Status', this.width / 2, 50);

        // Game info
        ctx.font = '24px Arial';
        ctx.fillStyle = '#bdc3c7';
        let yPos = 100;
        
        const gameInfo = [
            `Status: ${this.getStatusText(game.status)}`,
            `Fase: ${this.getPhaseText(game.phase)}`,
            `Hari: ${game.day}`,
            `Pemain: ${game.players.size}`
        ];

        gameInfo.forEach(info => {
            ctx.fillText(info, this.width / 2, yPos);
            yPos += 35;
        });

        // Players section
        yPos += 20;
        ctx.fillStyle = '#ecf0f1';
        ctx.font = 'bold 28px Arial';
        ctx.fillText('👥 Daftar Pemain', this.width / 2, yPos);
        yPos += 40;

        // Draw players
        const alivePlayers = Array.from(game.players.values()).filter(p => p.isAlive);
        const deadPlayers = Array.from(game.players.values()).filter(p => !p.isAlive);

        // Alive players
        if (alivePlayers.length > 0) {
            ctx.fillStyle = '#27ae60';
            ctx.font = 'bold 20px Arial';
            ctx.fillText('✅ Pemain Hidup', this.width / 2, yPos);
            yPos += 30;

            ctx.font = '16px Arial';
            ctx.fillStyle = '#2ecc71';
            
            const cols = 2;
            const colWidth = this.width / cols;
            let col = 0;
            let row = 0;

            alivePlayers.forEach((player, index) => {
                const x = (col * colWidth) + (colWidth / 2);
                const y = yPos + (row * 25);
                
                const roleInfo = this.getRoleDisplayInfo(player.role ? player.role.name : 'unknown');
                const text = `${roleInfo.emoji} ${player.name}`;
                
                ctx.textAlign = 'center';
                ctx.fillText(text, x, y);
                
                col++;
                if (col >= cols) {
                    col = 0;
                    row++;
                }
            });
            
            yPos += (Math.ceil(alivePlayers.length / cols) * 25) + 20;
        }

        // Dead players
        if (deadPlayers.length > 0) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('💀 Pemain Mati', this.width / 2, yPos);
            yPos += 30;

            ctx.font = '16px Arial';
            ctx.fillStyle = '#c0392b';
            
            deadPlayers.forEach(player => {
                const roleInfo = this.getRoleDisplayInfo(player.role ? player.role.name : 'unknown');
                const text = `${roleInfo.emoji} ${player.name} (${player.deathCause || 'Unknown'})`;
                ctx.fillText(text, this.width / 2, yPos);
                yPos += 25;
            });
        }

        return this.canvas.toBuffer('image/png');
    }

    // Generate voting results image
    async generateVotingImage(game, votes, eliminated = null) {
        this.initCanvas(800, 600);
        const ctx = this.ctx;

        // Background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#8e44ad');
        gradient.addColorStop(1, '#9b59b6');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Title
        ctx.fillStyle = '#ecf0f1';
        ctx.font = 'bold 32px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🗳️ Hasil Voting', this.width / 2, 50);

        // Vote counts
        const voteCounts = new Map();
        for (const [voterId, targetId] of votes) {
            const count = voteCounts.get(targetId) || 0;
            voteCounts.set(targetId, count + 1);
        }

        let yPos = 120;
        ctx.font = '20px Arial';
        ctx.fillStyle = '#ecf0f1';

        if (voteCounts.size === 0) {
            ctx.fillText('Tidak ada suara yang diberikan', this.width / 2, yPos);
        } else {
            // Sort by vote count
            const sortedVotes = Array.from(voteCounts.entries())
                .sort((a, b) => b[1] - a[1]);

            sortedVotes.forEach(([targetId, count], index) => {
                const target = game.getPlayer(targetId);
                const targetName = target ? target.name : 'Unknown';
                
                // Highlight eliminated player
                if (eliminated && targetId === eliminated.id) {
                    ctx.fillStyle = '#e74c3c';
                    ctx.fillRect(50, yPos - 25, this.width - 100, 35);
                    ctx.fillStyle = '#ecf0f1';
                }
                
                const text = `${index + 1}. ${targetName}: ${count} suara`;
                ctx.fillText(text, this.width / 2, yPos);
                yPos += 40;
                
                ctx.fillStyle = '#ecf0f1';
            });
        }

        // Eliminated player info
        if (eliminated) {
            yPos += 20;
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 24px Arial';
            ctx.fillText('💀 Pemain Tereliminasi', this.width / 2, yPos);
            yPos += 40;
            
            const roleInfo = this.getRoleDisplayInfo(eliminated.role ? eliminated.role.name : 'unknown');
            ctx.fillStyle = '#ecf0f1';
            ctx.font = '20px Arial';
            ctx.fillText(`${roleInfo.emoji} ${eliminated.name}`, this.width / 2, yPos);
            yPos += 30;
            ctx.fillText(`Peran: ${roleInfo.displayName}`, this.width / 2, yPos);
        }

        return this.canvas.toBuffer('image/png');
    }

    // Generate night phase image
    async generateNightImage(game) {
        this.initCanvas(800, 500);
        const ctx = this.ctx;

        // Dark background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#2c3e50');
        gradient.addColorStop(1, '#1a252f');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Moon
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.arc(this.width - 100, 80, 40, 0, 2 * Math.PI);
        ctx.fill();

        // Stars
        ctx.fillStyle = '#ecf0f1';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * this.width;
            const y = Math.random() * 200;
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, 2 * Math.PI);
            ctx.fill();
        }

        // Title
        ctx.fillStyle = '#ecf0f1';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🌙 Fase Malam', this.width / 2, 200);

        ctx.font = '20px Arial';
        ctx.fillStyle = '#bdc3c7';
        ctx.fillText(`Hari ke-${game.day}`, this.width / 2, 240);
        ctx.fillText('Werewolf dan peran khusus sedang beraksi...', this.width / 2, 280);

        // Active roles
        const activeRoles = this.getActiveNightRoles(game);
        if (activeRoles.length > 0) {
            ctx.fillText('Peran yang aktif:', this.width / 2, 320);
            let yPos = 350;
            activeRoles.forEach(role => {
                ctx.fillText(`${role.emoji} ${role.name}`, this.width / 2, yPos);
                yPos += 30;
            });
        }

        return this.canvas.toBuffer('image/png');
    }

    // Generate morning results image
    async generateMorningImage(game, nightResults) {
        this.initCanvas(800, 600);
        const ctx = this.ctx;

        // Morning background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#f39c12');
        gradient.addColorStop(1, '#e67e22');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Sun
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.arc(100, 80, 50, 0, 2 * Math.PI);
        ctx.fill();

        // Title
        ctx.fillStyle = '#2c3e50';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🌅 Hasil Malam', this.width / 2, 150);

        let yPos = 200;
        ctx.font = '20px Arial';

        if (nightResults.deaths && nightResults.deaths.length > 0) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 24px Arial';
            ctx.fillText('💀 Korban Malam Ini', this.width / 2, yPos);
            yPos += 40;

            ctx.font = '18px Arial';
            ctx.fillStyle = '#2c3e50';
            nightResults.deaths.forEach(death => {
                const roleInfo = this.getRoleDisplayInfo(death.role);
                ctx.fillText(`${roleInfo.emoji} ${death.name} (${death.cause})`, this.width / 2, yPos);
                yPos += 30;
            });
        } else {
            ctx.fillStyle = '#27ae60';
            ctx.font = 'bold 24px Arial';
            ctx.fillText('✅ Tidak Ada Korban', this.width / 2, yPos);
            yPos += 40;
            
            ctx.font = '18px Arial';
            ctx.fillStyle = '#2c3e50';
            ctx.fillText('Semua pemain selamat malam ini', this.width / 2, yPos);
        }

        return this.canvas.toBuffer('image/png');
    }

    getRoleDisplayInfo(roleName) {
        const roleInfos = {
            'warga': { emoji: '👨‍🌾', displayName: 'Warga' },
            'werewolf': { emoji: '🐺', displayName: 'Werewolf' },
            'alpha': { emoji: '🐺👑', displayName: 'Alpha Werewolf' },
            'seer': { emoji: '🔮', displayName: 'Seer' },
            'guardian': { emoji: '🛡️', displayName: 'Guardian' },
            'witch': { emoji: '🧙‍♀️', displayName: 'Witch' },
            'hunter': { emoji: '🏹', displayName: 'Hunter' },
            'sorcerer': { emoji: '🔮🌙', displayName: 'Sorcerer' },
            'tanner': { emoji: '🎭', displayName: 'Tanner' },
            'necromancer': { emoji: '💀', displayName: 'Necromancer' }
        };
        
        return roleInfos[roleName] || { emoji: '❓', displayName: 'Unknown' };
    }

    getStatusText(status) {
        const statusMap = {
            'waiting': '🟡 Menunggu Pemain',
            'playing': '🟢 Sedang Bermain',
            'ended': '🔴 Berakhir'
        };
        return statusMap[status] || status;
    }

    getPhaseText(phase) {
        const phaseMap = {
            'morning': '🌅 Pagi',
            'discussion': '☀️ Diskusi',
            'voting': '🌆 Voting',
            'night': '🌙 Malam'
        };
        return phaseMap[phase] || phase;
    }

    getActiveNightRoles(game) {
        const roles = [];
        const players = Array.from(game.players.values()).filter(p => p.isAlive);
        
        players.forEach(player => {
            if (player.role) {
                switch (player.role.name) {
                    case 'werewolf':
                    case 'alpha':
                        if (!roles.find(r => r.name === 'Werewolf')) {
                            roles.push({ emoji: '🐺', name: 'Werewolf' });
                        }
                        break;
                    case 'seer':
                        roles.push({ emoji: '🔮', name: 'Seer' });
                        break;
                    case 'guardian':
                        roles.push({ emoji: '🛡️', name: 'Guardian' });
                        break;
                    case 'witch':
                        if (!player.role.hasUsedHeal || !player.role.hasUsedPoison) {
                            roles.push({ emoji: '🧙‍♀️', name: 'Witch' });
                        }
                        break;
                    case 'sorcerer':
                        roles.push({ emoji: '🔮🌙', name: 'Sorcerer' });
                        break;
                    case 'necromancer':
                        if (!player.role.hasUsedAbility) {
                            roles.push({ emoji: '💀', name: 'Necromancer' });
                        }
                        break;
                }
            }
        });
        
        return roles;
    }
}

module.exports = ImageGenerator;