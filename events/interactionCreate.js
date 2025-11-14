const { Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction) {
        try {
            // Handle slash commands
            if (interaction.isChatInputCommand()) {
                await handleSlashCommand(interaction);
            }
            
            // Handle button interactions
            if (interaction.isButton()) {
                await handleButtonInteraction(interaction);
            }
            
            // Handle select menu interactions
            if (interaction.isStringSelectMenu()) {
                await handleSelectMenu(interaction);
            }
            
        } catch (error) {
            logger.error('Error in interactionCreate event:', error);
            
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: '❌ Terjadi kesalahan saat memproses interaksi.',
                    ephemeral: true
                }).catch(() => {});
            }
        }
    }
};

/**
 * Handle slash commands
 * @param {ChatInputCommandInteraction} interaction 
 */
async function handleSlashCommand(interaction) {
    const command = interaction.client.commands.get(interaction.commandName);
    
    if (!command) {
        logger.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }
    
    try {
        await command.execute(interaction);
        logger.info(`Slash command executed: ${interaction.commandName} by ${interaction.user.tag} in ${interaction.guild?.name || 'DM'}`);
    } catch (error) {
        logger.error(`Error executing slash command ${interaction.commandName}:`, error);
        
        const errorMessage = {
            content: '❌ Terjadi kesalahan saat menjalankan perintah ini!',
            ephemeral: true
        };
        
        if (interaction.replied || interaction.deferred) {
            interaction.followUp(errorMessage).catch(err => 
                logger.error('Failed to send error followup:', err)
            );
        } else {
            interaction.reply(errorMessage).catch(err => 
                logger.error('Failed to send error reply:', err)
            );
        }
    }
}

/**
 * Handle button interactions
 * @param {ButtonInteraction} interaction 
 */
async function handleButtonInteraction(interaction) {
    const { customId, guild, user } = interaction;
    
    // Get server configuration
    const serverConfig = new ServerConfig();
    const config = await serverConfig.getServerSettings(guild.id);
    
    switch (customId) {
        case 'view_rules':
            await handleViewRules(interaction, config);
            break;
            
        case 'get_roles':
            await handleGetRoles(interaction, config);
            break;
            
        case 'get_help':
            await handleGetHelp(interaction, config);
            break;
            
        case 'verify_member':
            await handleVerifyMember(interaction, config);
            break;
            
        case 'report_user':
            await handleReportUser(interaction, config);
            break;
            
        // AutoMod button interactions
        case 'automod_settings':
            await handleAutoModSettings(interaction);
            break;
            
        case 'automod_suspicious':
            await handleAutoModSuspicious(interaction);
            break;
            
        case 'automod_logs':
            await handleAutoModLogs(interaction);
            break;
            
        case 'automod_reset_confirm':
            await handleAutoModResetConfirm(interaction);
            break;
            
        case 'automod_reset_cancel':
            await handleAutoModResetCancel(interaction);
            break;
            
        default:
            await interaction.reply({
                content: '❌ Tombol tidak dikenal.',
                ephemeral: true
            });
    }
}

/**
 * Handle view rules button
 * @param {ButtonInteraction} interaction 
 * @param {Object} config 
 */
async function handleViewRules(interaction, config) {
    if (!config.rules_channel_id) {
        await interaction.reply({
            content: '❌ Channel peraturan belum dikonfigurasi.',
            ephemeral: true
        });
        return;
    }
    
    const rulesChannel = interaction.guild.channels.cache.get(config.rules_channel_id);
    if (!rulesChannel) {
        await interaction.reply({
            content: '❌ Channel peraturan tidak ditemukan.',
            ephemeral: true
        });
        return;
    }
    
    const rulesEmbed = new EmbedBuilder()
        .setTitle('📋 Peraturan Server')
        .setDescription(
            `Silakan baca peraturan server di ${rulesChannel}\n\n` +
            '**Penting:**\n' +
            '• Patuhi semua peraturan yang berlaku\n' +
            '• Hormati sesama member\n' +
            '• Jaga kebersihan chat\n' +
            '• Laporkan pelanggaran kepada moderator'
        )
        .setColor('#ffd700')
        .setFooter({ text: 'Terima kasih atas kerjasamanya!' })
        .setTimestamp();
    
    const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setLabel('Buka Channel Peraturan')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://discord.com/channels/${interaction.guild.id}/${config.rules_channel_id}`)
        );
    
    await interaction.reply({
        embeds: [rulesEmbed],
        components: [button],
        ephemeral: true
    });
    
    logger.info(`${interaction.user.username} viewed rules in ${interaction.guild.name}`);
}

/**
 * Handle get roles button
 * @param {ButtonInteraction} interaction 
 * @param {Object} config 
 */
async function handleGetRoles(interaction, config) {
    if (!config.roles_channel_id) {
        await interaction.reply({
            content: '❌ Channel roles belum dikonfigurasi.',
            ephemeral: true
        });
        return;
    }
    
    const rolesChannel = interaction.guild.channels.cache.get(config.roles_channel_id);
    if (!rolesChannel) {
        await interaction.reply({
            content: '❌ Channel roles tidak ditemukan.',
            ephemeral: true
        });
        return;
    }
    
    const rolesEmbed = new EmbedBuilder()
        .setTitle('🎭 Ambil Role')
        .setDescription(
            `Silakan ambil role sesuai minat Anda di ${rolesChannel}\n\n` +
            '**Role yang tersedia:**\n' +
            '• Role berdasarkan minat\n' +
            '• Role notifikasi\n' +
            '• Role aktivitas\n' +
            '• Dan masih banyak lagi!'
        )
        .setColor('#9b59b6')
        .setFooter({ text: 'Pilih role yang sesuai dengan minat Anda!' })
        .setTimestamp();
    
    const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setLabel('Buka Channel Roles')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://discord.com/channels/${interaction.guild.id}/${config.roles_channel_id}`)
        );
    
    await interaction.reply({
        embeds: [rolesEmbed],
        components: [button],
        ephemeral: true
    });
    
    logger.info(`${interaction.user.username} accessed roles in ${interaction.guild.name}`);
}

/**
 * Handle get help button
 * @param {ButtonInteraction} interaction 
 * @param {Object} config 
 */
async function handleGetHelp(interaction, config) {
    const helpEmbed = new EmbedBuilder()
        .setTitle('❓ Bantuan & Dukungan')
        .setDescription(
            'Selamat datang! Berikut adalah informasi yang mungkin Anda butuhkan:\n\n' +
            '**📋 Command Bot:**\n' +
            '• `ww bantuan` - Menampilkan daftar command\n' +
            '• `ww buat` - Membuat game Werewolf\n' +
            '• `ww help` - Bantuan umum\n' +
            '• `ww rules` - Peraturan game\n\n' +
            '**🎮 Cara Bermain:**\n' +
            '• Gunakan command `ww buat` untuk memulai game\n' +
            '• Ikuti instruksi yang diberikan bot\n' +
            '• Berpartisipasi dalam voting dan diskusi\n\n' +
            '**🆘 Butuh Bantuan Lebih?**\n' +
            '• Hubungi moderator server\n' +
            '• Baca channel peraturan\n' +
            '• Tanyakan di channel umum'
        )
        .setColor('#3498db')
        .setThumbnail(interaction.guild.iconURL())
        .setFooter({ text: 'Selamat bermain dan bersenang-senang!' })
        .setTimestamp();
    
    const buttons = new ActionRowBuilder();
    
    // Add rules button if configured
    if (config.rules_channel_id) {
        buttons.addComponents(
            new ButtonBuilder()
                .setCustomId('view_rules')
                .setLabel('📋 Lihat Peraturan')
                .setStyle(ButtonStyle.Primary)
        );
    }
    
    // Add roles button if configured
    if (config.roles_channel_id) {
        buttons.addComponents(
            new ButtonBuilder()
                .setCustomId('get_roles')
                .setLabel('🎭 Ambil Role')
                .setStyle(ButtonStyle.Secondary)
        );
    }
    
    // Add report button
    buttons.addComponents(
        new ButtonBuilder()
            .setCustomId('report_user')
            .setLabel('🚨 Laporkan Masalah')
            .setStyle(ButtonStyle.Danger)
    );
    
    const messageOptions = {
        embeds: [helpEmbed],
        ephemeral: true
    };
    
    if (buttons.components.length > 0) {
        messageOptions.components = [buttons];
    }
    
    await interaction.reply(messageOptions);
    
    logger.info(`${interaction.user.username} requested help in ${interaction.guild.name}`);
}

/**
 * Handle verify member button
 * @param {ButtonInteraction} interaction 
 * @param {Object} config 
 */
async function handleVerifyMember(interaction, config) {
    const member = interaction.member;
    
    if (!config.verified_role_id) {
        await interaction.reply({
            content: '❌ Role verified belum dikonfigurasi.',
            ephemeral: true
        });
        return;
    }
    
    const verifiedRole = interaction.guild.roles.cache.get(config.verified_role_id);
    if (!verifiedRole) {
        await interaction.reply({
            content: '❌ Role verified tidak ditemukan.',
            ephemeral: true
        });
        return;
    }
    
    if (member.roles.cache.has(config.verified_role_id)) {
        await interaction.reply({
            content: '✅ Anda sudah terverifikasi!',
            ephemeral: true
        });
        return;
    }
    
    try {
        await member.roles.add(verifiedRole);
        
        await interaction.reply({
            content: `✅ Selamat! Anda telah berhasil terverifikasi dan mendapat role **${verifiedRole.name}**!`,
            ephemeral: true
        });
        
        logger.info(`${interaction.user.username} verified in ${interaction.guild.name}`);
        
    } catch (error) {
        logger.error(`Failed to verify ${interaction.user.username}:`, error);
        
        await interaction.reply({
            content: '❌ Gagal memberikan role verified. Hubungi moderator.',
            ephemeral: true
        });
    }
}

/**
 * Handle report user button
 * @param {ButtonInteraction} interaction 
 * @param {Object} config 
 */
async function handleReportUser(interaction, config) {
    const reportEmbed = new EmbedBuilder()
        .setTitle('🚨 Laporkan Masalah')
        .setDescription(
            'Jika Anda menemukan masalah atau pelanggaran, silakan laporkan kepada moderator:\n\n' +
            '**Cara Melaporkan:**\n' +
            '• Screenshot bukti pelanggaran\n' +
            '• Jelaskan kronologi kejadian\n' +
            '• Sebutkan user yang melanggar\n' +
            '• Hubungi moderator melalui DM\n\n' +
            '**Jenis Pelanggaran:**\n' +
            '• Spam atau flood\n' +
            '• Konten tidak pantas\n' +
            '• Harassment atau bullying\n' +
            '• Pelanggaran peraturan lainnya\n\n' +
            '⚠️ **Peringatan:** Laporan palsu akan dikenakan sanksi.'
        )
        .setColor('#e74c3c')
        .setFooter({ text: 'Terima kasih telah membantu menjaga keamanan server!' })
        .setTimestamp();
    
    await interaction.reply({
        embeds: [reportEmbed],
        ephemeral: true
    });
    
    logger.info(`${interaction.user.username} accessed report system in ${interaction.guild.name}`);
}

/**
 * Handle select menu interactions
 * @param {StringSelectMenuInteraction} interaction 
 */
async function handleSelectMenu(interaction) {
    // This can be expanded for select menus if needed
    await interaction.reply({
        content: '❌ Select menu tidak tersedia saat ini.',
        ephemeral: true
    });
}

/**
 * Handle AutoMod Settings button
 * @param {ButtonInteraction} interaction 
 */
async function handleAutoModSettings(interaction) {
    try {
        const automodCommand = interaction.client.commands.get('automod');
        if (automodCommand) {
            // Create a mock message object for the command
            const mockMessage = {
                guild: interaction.guild,
                member: interaction.member,
                reply: async (options) => {
                    await interaction.reply(options);
                }
            };
            
            await automodCommand.execute(mockMessage, ['settings']);
        } else {
            await interaction.reply({
                content: '❌ AutoMod command tidak ditemukan.',
                ephemeral: true
            });
        }
    } catch (error) {
        logger.error('Error handling automod settings button:', error);
        await interaction.reply({
            content: '❌ Terjadi kesalahan saat mengakses pengaturan auto-moderasi.',
            ephemeral: true
        });
    }
}

/**
 * Handle AutoMod Suspicious Activity button
 * @param {ButtonInteraction} interaction 
 */
async function handleAutoModSuspicious(interaction) {
    try {
        const automodCommand = interaction.client.commands.get('automod');
        if (automodCommand) {
            const mockMessage = {
                guild: interaction.guild,
                member: interaction.member,
                reply: async (options) => {
                    await interaction.reply(options);
                }
            };
            
            await automodCommand.execute(mockMessage, ['suspicious']);
        } else {
            await interaction.reply({
                content: '❌ AutoMod command tidak ditemukan.',
                ephemeral: true
            });
        }
    } catch (error) {
        logger.error('Error handling automod suspicious button:', error);
        await interaction.reply({
            content: '❌ Terjadi kesalahan saat mengakses aktivitas mencurigakan.',
            ephemeral: true
        });
    }
}

/**
 * Handle AutoMod Logs button
 * @param {ButtonInteraction} interaction 
 */
async function handleAutoModLogs(interaction) {
    try {
        const modlogCommand = interaction.client.commands.get('modlog');
        if (modlogCommand) {
            const mockMessage = {
                guild: interaction.guild,
                member: interaction.member,
                reply: async (options) => {
                    await interaction.reply(options);
                }
            };
            
            await modlogCommand.execute(mockMessage, []);
        } else {
            await interaction.reply({
                content: '❌ Modlog command tidak ditemukan.',
                ephemeral: true
            });
        }
    } catch (error) {
        logger.error('Error handling automod logs button:', error);
        await interaction.reply({
            content: '❌ Terjadi kesalahan saat mengakses log moderasi.',
            ephemeral: true
        });
    }
}

/**
 * Handle AutoMod Reset Confirm button
 * @param {ButtonInteraction} interaction 
 */
async function handleAutoModResetConfirm(interaction) {
    try {
        const { PermissionFlagsBits } = require('discord.js');
        
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            await interaction.reply({
                content: '❌ Anda harus memiliki permission Administrator untuk melakukan reset.',
                ephemeral: true
            });
            return;
        }
        
        const serverConfig = new ServerConfig();
        
        // Reset auto-moderation settings to default
        const defaultSettings = {
            auto_actions: {
                mute_threshold: 3,
                kick_threshold: 5,
                ban_threshold: 7,
                mute_duration: 600000 // 10 minutes
            },
            dm_on_action: true
        };
        
        await serverConfig.updateModerationSettings(interaction.guild.id, defaultSettings);
        
        const embed = new EmbedBuilder()
            .setTitle('✅ Auto-Moderation Reset')
            .setDescription('Pengaturan auto-moderasi telah direset ke default.')
            .addFields(
                {
                    name: '🔄 Reset Settings',
                    value: 
                        `**Auto-Mute:** 3 warnings → 10 minutes\n` +
                        `**Auto-Kick:** 5 warnings\n` +
                        `**Auto-Ban:** 7 warnings\n` +
                        `**DM on Action:** Enabled`,
                    inline: false
                }
            )
            .setColor('#2ecc71')
            .setTimestamp();
        
        await interaction.update({ embeds: [embed], components: [] });
        
        // Log the reset action
        await serverConfig.addModerationLog(
            interaction.guild.id,
            'system',
            interaction.user.id,
            'settings_reset',
            'Auto-moderation settings reset to default'
        );
        
    } catch (error) {
        logger.error('Error handling automod reset confirm:', error);
        await interaction.reply({
            content: '❌ Terjadi kesalahan saat mereset pengaturan.',
            ephemeral: true
        });
    }
}

/**
 * Handle AutoMod Reset Cancel button
 * @param {ButtonInteraction} interaction 
 */
async function handleAutoModResetCancel(interaction) {
    const embed = new EmbedBuilder()
        .setTitle('❌ Reset Dibatalkan')
        .setDescription('Pengaturan auto-moderasi tidak direset.')
        .setColor('#95a5a6')
        .setTimestamp();
    
    await interaction.update({ embeds: [embed], components: [] });
}