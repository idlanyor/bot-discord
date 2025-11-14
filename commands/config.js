const { EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');
const ms = require('ms');

module.exports = {
    data: {
        name: 'config',
        description: 'Konfigurasi pengaturan server (moderasi, welcome, leave)',
        usage: 'config [kategori]',
        aliases: ['settings', 'setup'],
        cooldown: 5
    },
    
    async execute(message, args) {
        try {
            // Check if user has permission
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return message.reply('❌ Anda harus memiliki permission Administrator untuk menggunakan command ini!');
            }
            
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Wait for initialization
            
            // If no arguments, show main config menu
            if (args.length === 0) {
                return await this.showMainMenu(message, serverConfig);
            }
            
            const category = args[0].toLowerCase();
            
            switch (category) {
                case 'welcome':
                case 'greet':
                    return await this.configureWelcome(message, args.slice(1), serverConfig);
                    
                case 'leave':
                case 'goodbye':
                    return await this.configureLeave(message, args.slice(1), serverConfig);
                    
                case 'moderation':
                case 'mod':
                    return await this.configureModerationSettings(message, args.slice(1), serverConfig);
                    
                case 'modlog':
                case 'log':
                    return await this.configureModerationLog(message, args.slice(1), serverConfig);
                    
                case 'automod':
                case 'auto':
                    return await this.configureAutoMod(message, args.slice(1), serverConfig);
                    
                case 'view':
                case 'show':
                    return await this.showCurrentConfig(message, serverConfig);
                    
                default:
                    return await this.showMainMenu(message, serverConfig);
            }
            
        } catch (error) {
            logger.error('Error in config command:', error);
            return message.reply('❌ Terjadi kesalahan saat mengakses konfigurasi server.');
        }
    },
    
    async showMainMenu(message, serverConfig) {
        const embed = new EmbedBuilder()
            .setTitle('⚙️ Konfigurasi Server')
            .setDescription(
                'Pilih kategori yang ingin dikonfigurasi:\n\n' +
                '🎉 **Welcome** - Pengaturan pesan selamat datang\n' +
                '👋 **Leave** - Pengaturan pesan perpisahan\n' +
                '🛡️ **Moderation** - Pengaturan moderasi umum\n' +
                '📋 **Modlog** - Pengaturan log moderasi\n' +
                '🤖 **AutoMod** - Pengaturan moderasi otomatis\n' +
                '👁️ **View** - Lihat konfigurasi saat ini\n\n' +
                '**Penggunaan:**\n' +
                '• `config welcome` - Konfigurasi welcome\n' +
                '• `config moderation` - Konfigurasi moderasi\n' +
                '• `config view` - Lihat semua pengaturan'
            )
            .setColor('#3498db')
            .setFooter({ text: `Server: ${message.guild.name}` })
            .setTimestamp();
        
        return await message.reply({ embeds: [embed] });
    },
    
    async configureWelcome(message, args, serverConfig) {
        if (args.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('🎉 Konfigurasi Welcome')
                .setDescription(
                    '**Pengaturan yang tersedia:**\n\n' +
                    '• `config welcome enable` - Aktifkan welcome\n' +
                    '• `config welcome disable` - Nonaktifkan welcome\n' +
                    '• `config welcome channel #channel` - Set channel welcome\n' +
                    '• `config welcome message <pesan>` - Set pesan welcome\n' +
                    '• `config welcome dm enable/disable` - Welcome via DM\n' +
                    '• `config welcome role @role` - Auto-assign role\n' +
                    '• `config welcome color #hex` - Warna kartu welcome'
                )
                .setColor('#2ecc71')
                .setTimestamp();
            
            return await message.reply({ embeds: [embed] });
        }
        
        const action = args[0].toLowerCase();
        const config = await serverConfig.getServerSettings(message.guild.id);
        
        switch (action) {
            case 'enable':
                await serverConfig.updateServerSettings(message.guild.id, { welcome_enabled: true });
                return await message.reply('✅ Welcome system telah diaktifkan!');
                
            case 'disable':
                await serverConfig.updateServerSettings(message.guild.id, { welcome_enabled: false });
                return await message.reply('❌ Welcome system telah dinonaktifkan!');
                
            case 'channel':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config welcome channel #channel`');
                }
                
                const channelMention = args[1];
                const channelId = channelMention.replace(/[<#>]/g, '');
                const channel = message.guild.channels.cache.get(channelId);
                
                if (!channel || channel.type !== 0) {
                    return await message.reply('❌ Channel tidak ditemukan atau bukan text channel!');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { welcome_channel_id: channelId });
                return await message.reply(`✅ Welcome channel telah diset ke ${channel}!`);
                
            case 'message':
                if (args.length < 2) {
                    return await message.reply('❌ Penggunaan: `config welcome message <pesan>`\n\nVariabel yang tersedia:\n• `{user}` - Mention user\n• `{username}` - Username\n• `{server}` - Nama server\n• `{membercount}` - Jumlah member');
                }
                
                const welcomeMessage = args.slice(1).join(' ');
                await serverConfig.updateServerSettings(message.guild.id, { welcome_message: welcomeMessage });
                return await message.reply('✅ Pesan welcome telah diperbarui!');
                
            case 'dm':
                if (!args[1] || !['enable', 'disable'].includes(args[1].toLowerCase())) {
                    return await message.reply('❌ Penggunaan: `config welcome dm enable/disable`');
                }
                
                const dmEnabled = args[1].toLowerCase() === 'enable';
                await serverConfig.updateServerSettings(message.guild.id, { welcome_dm_enabled: dmEnabled });
                return await message.reply(`✅ Welcome DM telah ${dmEnabled ? 'diaktifkan' : 'dinonaktifkan'}!`);
                
            case 'role':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config welcome role @role` atau `config welcome role none` untuk menghapus');
                }
                
                if (args[1].toLowerCase() === 'none') {
                    await serverConfig.updateServerSettings(message.guild.id, { welcome_auto_role_id: null });
                    return await message.reply('✅ Auto-assign role telah dihapus!');
                }
                
                const roleMention = args[1];
                const roleId = roleMention.replace(/[<@&>]/g, '');
                const role = message.guild.roles.cache.get(roleId);
                
                if (!role) {
                    return await message.reply('❌ Role tidak ditemukan!');
                }
                
                if (role.position >= message.guild.members.me.roles.highest.position) {
                    return await message.reply('❌ Bot tidak dapat memberikan role yang sama atau lebih tinggi dari role bot!');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { welcome_auto_role_id: roleId });
                return await message.reply(`✅ Auto-assign role telah diset ke ${role}!`);
                
            case 'color':
                if (!args[1] || !/^#[0-9A-F]{6}$/i.test(args[1])) {
                    return await message.reply('❌ Penggunaan: `config welcome color #hex`\nContoh: `config welcome color #3498db`');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { welcome_card_color: args[1] });
                return await message.reply(`✅ Warna kartu welcome telah diset ke ${args[1]}!`);
                
            default:
                return await this.configureWelcome(message, [], serverConfig);
        }
    },
    
    async configureLeave(message, args, serverConfig) {
        if (args.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('👋 Konfigurasi Leave')
                .setDescription(
                    '**Pengaturan yang tersedia:**\n\n' +
                    '• `config leave enable` - Aktifkan leave\n' +
                    '• `config leave disable` - Nonaktifkan leave\n' +
                    '• `config leave channel #channel` - Set channel leave\n' +
                    '• `config leave message <pesan>` - Set pesan leave\n' +
                    '• `config leave color #hex` - Warna kartu leave'
                )
                .setColor('#e74c3c')
                .setTimestamp();
            
            return await message.reply({ embeds: [embed] });
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'enable':
                await serverConfig.updateServerSettings(message.guild.id, { leave_enabled: true });
                return await message.reply('✅ Leave system telah diaktifkan!');
                
            case 'disable':
                await serverConfig.updateServerSettings(message.guild.id, { leave_enabled: false });
                return await message.reply('❌ Leave system telah dinonaktifkan!');
                
            case 'channel':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config leave channel #channel`');
                }
                
                const channelMention = args[1];
                const channelId = channelMention.replace(/[<#>]/g, '');
                const channel = message.guild.channels.cache.get(channelId);
                
                if (!channel || channel.type !== 0) {
                    return await message.reply('❌ Channel tidak ditemukan atau bukan text channel!');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { leave_channel_id: channelId });
                return await message.reply(`✅ Leave channel telah diset ke ${channel}!`);
                
            case 'message':
                if (args.length < 2) {
                    return await message.reply('❌ Penggunaan: `config leave message <pesan>`\n\nVariabel yang tersedia:\n• `{username}` - Username\n• `{server}` - Nama server\n• `{membercount}` - Jumlah member\n• `{duration}` - Durasi keanggotaan');
                }
                
                const leaveMessage = args.slice(1).join(' ');
                await serverConfig.updateServerSettings(message.guild.id, { leave_message: leaveMessage });
                return await message.reply('✅ Pesan leave telah diperbarui!');
                
            case 'color':
                if (!args[1] || !/^#[0-9A-F]{6}$/i.test(args[1])) {
                    return await message.reply('❌ Penggunaan: `config leave color #hex`\nContoh: `config leave color #e74c3c`');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { leave_card_color: args[1] });
                return await message.reply(`✅ Warna kartu leave telah diset ke ${args[1]}!`);
                
            default:
                return await this.configureLeave(message, [], serverConfig);
        }
    },
    
    async configureModerationSettings(message, args, serverConfig) {
        if (args.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('🛡️ Konfigurasi Moderasi')
                .setDescription(
                    '**Pengaturan yang tersedia:**\n\n' +
                    '• `config mod enable` - Aktifkan sistem moderasi\n' +
                    '• `config mod disable` - Nonaktifkan sistem moderasi\n' +
                    '• `config mod prefix <prefix>` - Set prefix moderasi\n' +
                    '• `config mod role @role` - Set role moderator\n' +
                    '• `config mod dm enable/disable` - DM untuk tindakan moderasi'
                )
                .setColor('#9b59b6')
                .setTimestamp();
            
            return await message.reply({ embeds: [embed] });
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'enable':
                await serverConfig.updateModerationSettings(message.guild.id, { enabled: true });
                return await message.reply('✅ Sistem moderasi telah diaktifkan!');
                
            case 'disable':
                await serverConfig.updateModerationSettings(message.guild.id, { enabled: false });
                return await message.reply('❌ Sistem moderasi telah dinonaktifkan!');
                
            case 'role':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config mod role @role`');
                }
                
                const roleMention = args[1];
                const roleId = roleMention.replace(/[<@&>]/g, '');
                const role = message.guild.roles.cache.get(roleId);
                
                if (!role) {
                    return await message.reply('❌ Role tidak ditemukan!');
                }
                
                await serverConfig.updateModerationSettings(message.guild.id, { moderator_role_id: roleId });
                return await message.reply(`✅ Role moderator telah diset ke ${role}!`);
                
            case 'dm':
                if (!args[1] || !['enable', 'disable'].includes(args[1].toLowerCase())) {
                    return await message.reply('❌ Penggunaan: `config mod dm enable/disable`');
                }
                
                const dmEnabled = args[1].toLowerCase() === 'enable';
                await serverConfig.updateModerationSettings(message.guild.id, { dm_on_action: dmEnabled });
                return await message.reply(`✅ DM moderasi telah ${dmEnabled ? 'diaktifkan' : 'dinonaktifkan'}!`);
                
            default:
                return await this.configureModerationSettings(message, [], serverConfig);
        }
    },
    
    async configureModerationLog(message, args, serverConfig) {
        if (args.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('📋 Konfigurasi Moderation Log')
                .setDescription(
                    '**Pengaturan yang tersedia:**\n\n' +
                    '• `config modlog channel #channel` - Set channel log\n' +
                    '• `config modlog disable` - Nonaktifkan log\n' +
                    '• `config modlog events <events>` - Set event yang di-log'
                )
                .setColor('#34495e')
                .setTimestamp();
            
            return await message.reply({ embeds: [embed] });
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'channel':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config modlog channel #channel`');
                }
                
                const channelMention = args[1];
                const channelId = channelMention.replace(/[<#>]/g, '');
                const channel = message.guild.channels.cache.get(channelId);
                
                if (!channel || channel.type !== 0) {
                    return await message.reply('❌ Channel tidak ditemukan atau bukan text channel!');
                }
                
                await serverConfig.updateServerSettings(message.guild.id, { modlog_channel_id: channelId });
                return await message.reply(`✅ Modlog channel telah diset ke ${channel}!`);
                
            case 'disable':
                await serverConfig.updateServerSettings(message.guild.id, { modlog_channel_id: null });
                return await message.reply('❌ Moderation log telah dinonaktifkan!');
                
            default:
                return await this.configureModerationLog(message, [], serverConfig);
        }
    },
    
    async configureAutoMod(message, args, serverConfig) {
        if (args.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('🤖 Konfigurasi Auto Moderation')
                .setDescription(
                    '**Pengaturan yang tersedia:**\n\n' +
                    '• `config auto warn <jumlah>` - Auto-mute setelah X warnings\n' +
                    '• `config auto kick <jumlah>` - Auto-kick setelah X warnings\n' +
                    '• `config auto ban <jumlah>` - Auto-ban setelah X warnings\n' +
                    '• `config auto mutetime <durasi>` - Durasi auto-mute\n' +
                    '• `config auto disable` - Nonaktifkan semua auto-mod'
                )
                .setColor('#f39c12')
                .setTimestamp();
            
            return await message.reply({ embeds: [embed] });
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'warn':
            case 'mute':
                if (!args[1] || isNaN(parseInt(args[1]))) {
                    return await message.reply('❌ Penggunaan: `config auto warn <jumlah>`\nContoh: `config auto warn 3`');
                }
                
                const warnCount = parseInt(args[1]);
                if (warnCount < 1 || warnCount > 10) {
                    return await message.reply('❌ Jumlah warning harus antara 1-10!');
                }
                
                await serverConfig.updateModerationSettings(message.guild.id, { auto_mute_warnings: warnCount });
                return await message.reply(`✅ Auto-mute telah diset untuk ${warnCount} warnings!`);
                
            case 'kick':
                if (!args[1] || isNaN(parseInt(args[1]))) {
                    return await message.reply('❌ Penggunaan: `config auto kick <jumlah>`\nContoh: `config auto kick 5`');
                }
                
                const kickCount = parseInt(args[1]);
                if (kickCount < 1 || kickCount > 15) {
                    return await message.reply('❌ Jumlah warning harus antara 1-15!');
                }
                
                await serverConfig.updateModerationSettings(message.guild.id, { auto_kick_warnings: kickCount });
                return await message.reply(`✅ Auto-kick telah diset untuk ${kickCount} warnings!`);
                
            case 'ban':
                if (!args[1] || isNaN(parseInt(args[1]))) {
                    return await message.reply('❌ Penggunaan: `config auto ban <jumlah>`\nContoh: `config auto ban 7`');
                }
                
                const banCount = parseInt(args[1]);
                if (banCount < 1 || banCount > 20) {
                    return await message.reply('❌ Jumlah warning harus antara 1-20!');
                }
                
                await serverConfig.updateModerationSettings(message.guild.id, { auto_ban_warnings: banCount });
                return await message.reply(`✅ Auto-ban telah diset untuk ${banCount} warnings!`);
                
            case 'mutetime':
                if (!args[1]) {
                    return await message.reply('❌ Penggunaan: `config auto mutetime <durasi>`\nContoh: `config auto mutetime 1h`');
                }
                
                const duration = ms(args[1]);
                if (!duration || duration < 60000 || duration > 2419200000) { // 1 minute to 28 days
                    return await message.reply('❌ Durasi tidak valid! Gunakan format seperti: `10m`, `1h`, `1d` (minimal 1 menit, maksimal 28 hari)');
                }
                
                await serverConfig.updateModerationSettings(message.guild.id, { auto_mute_duration: duration });
                return await message.reply(`✅ Durasi auto-mute telah diset ke ${ms(duration, { long: true })}!`);
                
            case 'disable':
                await serverConfig.updateModerationSettings(message.guild.id, {
                    auto_mute_warnings: null,
                    auto_kick_warnings: null,
                    auto_ban_warnings: null
                });
                return await message.reply('❌ Semua auto-moderation telah dinonaktifkan!');
                
            default:
                return await this.configureAutoMod(message, [], serverConfig);
        }
    },
    
    async showCurrentConfig(message, serverConfig) {
        const serverSettings = await serverConfig.getServerSettings(message.guild.id);
        const modSettings = await serverConfig.getModerationSettings(message.guild.id);
        
        const embed = new EmbedBuilder()
            .setTitle(`⚙️ Konfigurasi Server: ${message.guild.name}`)
            .setColor('#3498db')
            .setTimestamp();
        
        // Welcome Settings
        const welcomeChannel = serverSettings.welcome_channel_id ? 
            message.guild.channels.cache.get(serverSettings.welcome_channel_id) : null;
        const welcomeRole = serverSettings.welcome_auto_role_id ? 
            message.guild.roles.cache.get(serverSettings.welcome_auto_role_id) : null;
        
        embed.addFields({
            name: '🎉 Welcome Settings',
            value: 
                `**Status:** ${serverSettings.welcome_enabled ? '✅ Aktif' : '❌ Nonaktif'}\n` +
                `**Channel:** ${welcomeChannel || 'Tidak diset'}\n` +
                `**DM:** ${serverSettings.welcome_dm_enabled ? '✅ Aktif' : '❌ Nonaktif'}\n` +
                `**Auto Role:** ${welcomeRole || 'Tidak diset'}\n` +
                `**Warna Kartu:** ${serverSettings.welcome_card_color || '#3498db'}`,
            inline: true
        });
        
        // Leave Settings
        const leaveChannel = serverSettings.leave_channel_id ? 
            message.guild.channels.cache.get(serverSettings.leave_channel_id) : null;
        
        embed.addFields({
            name: '👋 Leave Settings',
            value: 
                `**Status:** ${serverSettings.leave_enabled ? '✅ Aktif' : '❌ Nonaktif'}\n` +
                `**Channel:** ${leaveChannel || 'Tidak diset'}\n` +
                `**Warna Kartu:** ${serverSettings.leave_card_color || '#e74c3c'}`,
            inline: true
        });
        
        // Moderation Settings
        const modlogChannel = serverSettings.modlog_channel_id ? 
            message.guild.channels.cache.get(serverSettings.modlog_channel_id) : null;
        const modRole = modSettings.moderator_role_id ? 
            message.guild.roles.cache.get(modSettings.moderator_role_id) : null;
        
        embed.addFields({
            name: '🛡️ Moderation Settings',
            value: 
                `**Status:** ${modSettings.enabled ? '✅ Aktif' : '❌ Nonaktif'}\n` +
                `**Modlog Channel:** ${modlogChannel || 'Tidak diset'}\n` +
                `**Moderator Role:** ${modRole || 'Tidak diset'}\n` +
                `**DM on Action:** ${modSettings.dm_on_action ? '✅ Aktif' : '❌ Nonaktif'}`,
            inline: false
        });
        
        // Auto Moderation Settings
        embed.addFields({
            name: '🤖 Auto Moderation',
            value: 
                `**Auto-mute:** ${modSettings.auto_mute_warnings ? `${modSettings.auto_mute_warnings} warnings` : 'Nonaktif'}\n` +
                `**Auto-kick:** ${modSettings.auto_kick_warnings ? `${modSettings.auto_kick_warnings} warnings` : 'Nonaktif'}\n` +
                `**Auto-ban:** ${modSettings.auto_ban_warnings ? `${modSettings.auto_ban_warnings} warnings` : 'Nonaktif'}\n` +
                `**Mute Duration:** ${modSettings.auto_mute_duration ? ms(modSettings.auto_mute_duration, { long: true }) : '1 jam'}`,
            inline: false
        });
        
        return await message.reply({ embeds: [embed] });
    }
};