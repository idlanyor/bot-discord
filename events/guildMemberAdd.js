const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const WelcomeLeaveGenerator = require('../utils/WelcomeLeaveGenerator');
const ServerConfig = require('../utils/ServerConfig');
const logger = require('../utils/logger');

module.exports = {
    name: 'guildMemberAdd',
    async execute(member) {
        try {
            const guild = member.guild;
            const user = member.user;
            
            // Skip if user is a bot
            if (user.bot) return;
            
            logger.info(`New member joined: ${user.username} in guild ${guild.name}`);
            
            // Get server configuration
            const serverConfig = new ServerConfig();
            await serverConfig.ensureReady(); // Add this line
            const config = await serverConfig.getServerSettings(guild.id);
            
            // Check if welcome messages are enabled
            if (!config.welcome_enabled) {
                logger.debug(`Welcome messages disabled for guild ${guild.name}`);
                return;
            }
            
            // Get welcome channel
            const welcomeChannel = guild.channels.cache.get(config.welcome_channel_id);
            if (!welcomeChannel) {
                logger.warn(`Welcome channel not found for guild ${guild.name}`);
                return;
            }
            
            // Check if bot has permission to send messages
            if (!welcomeChannel.permissionsFor(guild.members.me).has(['SendMessages', 'AttachFiles'])) {
                logger.warn(`No permission to send welcome message in ${welcomeChannel.name}`);
                return;
            }
            
            // Generate welcome card
            const generator = new WelcomeLeaveGenerator();
            
            const cardOptions = {
                user: user,
                guild: guild,
                message: config.welcome_message || `Selamat datang ${user.displayName} di ${guild.name}! 🎉`,
                color: config.welcome_color || '#00ff00',
                background: config.welcome_background || null
            };
            
            const welcomeCard = await generator.generateWelcomeCard(cardOptions);
            
            // Create welcome embed
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎉 Member Baru!')
                .setDescription(
                    `**${user.displayName}** telah bergabung dengan server!\n\n` +
                    `👤 **Username:** ${user.username}\n` +
                    `🆔 **User ID:** ${user.id}\n` +
                    `📅 **Akun dibuat:** <t:${Math.floor(user.createdTimestamp / 1000)}:R>\n` +
                    `👥 **Member ke-${guild.memberCount}**`
                )
                .setColor(config.welcome_color || '#00ff00')
                .setThumbnail(user.displayAvatarURL({ size: 256 }))
                .setFooter({ 
                    text: `${guild.name} • ${new Date().toLocaleDateString('id-ID')}`, 
                    iconURL: guild.iconURL() 
                })
                .setTimestamp();
            
            // Create interactive buttons
            const buttons = new ActionRowBuilder();
            
            // Rules button
            if (config.rules_channel_id) {
                buttons.addComponents(
                    new ButtonBuilder()
                        .setCustomId('view_rules')
                        .setLabel('📋 Lihat Peraturan')
                        .setStyle(ButtonStyle.Primary)
                );
            }
            
            // Roles button
            if (config.roles_channel_id) {
                buttons.addComponents(
                    new ButtonBuilder()
                        .setCustomId('get_roles')
                        .setLabel('🎭 Ambil Role')
                        .setStyle(ButtonStyle.Secondary)
                );
            }
            
            // Help button
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId('get_help')
                    .setLabel('❓ Bantuan')
                    .setStyle(ButtonStyle.Success)
            );
            
            // Send welcome message
            const messageOptions = {
                content: config.welcome_ping ? `<@${user.id}>` : null,
                embeds: [welcomeEmbed],
                files: [welcomeCard]
            };
            
            // Add buttons if any were created
            if (buttons.components.length > 0) {
                messageOptions.components = [buttons];
            }
            
            await welcomeChannel.send(messageOptions);
            
            // Auto-assign roles if configured
            if (config.auto_role_id) {
                try {
                    const autoRole = guild.roles.cache.get(config.auto_role_id);
                    if (autoRole && guild.members.me.permissions.has('ManageRoles')) {
                        await member.roles.add(autoRole);
                        logger.info(`Auto-assigned role ${autoRole.name} to ${user.username}`);
                    }
                } catch (error) {
                    logger.error(`Failed to auto-assign role to ${user.username}:`, error);
                }
            }
            
            // Send DM welcome message if enabled
            if (config.welcome_dm_enabled && config.welcome_dm_message) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setTitle(`Selamat datang di ${guild.name}! 🎉`)
                        .setDescription(config.welcome_dm_message)
                        .setColor(config.welcome_color || '#00ff00')
                        .setThumbnail(guild.iconURL())
                        .setFooter({ text: guild.name, iconURL: guild.iconURL() })
                        .setTimestamp();
                    
                    await user.send({ embeds: [dmEmbed] });
                    logger.info(`Sent DM welcome message to ${user.username}`);
                } catch (error) {
                    logger.warn(`Failed to send DM to ${user.username}:`, error.message);
                }
            }
            
            // Log the welcome event
            await serverConfig.addModerationLog(guild.id, {
                type: 'member_join',
                target_user_id: user.id,
                target_username: user.username,
                moderator_user_id: null,
                moderator_username: 'System',
                reason: 'Member joined server',
                details: {
                    member_count: guild.memberCount,
                    account_age: Date.now() - user.createdTimestamp,
                    welcome_sent: true
                }
            });
            
            logger.info(`Welcome message sent for ${user.username} in ${guild.name}`);
            
        } catch (error) {
            logger.error('Error in guildMemberAdd event:', error);
        }
    }
};