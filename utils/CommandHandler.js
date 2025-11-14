const fs = require('fs');
const path = require('path');
const { errorHandler, logger } = require('./ErrorHandler');

class CommandHandler {
    constructor() {
        this.commands = new Map();
        this.aliases = new Map();
        this.cooldowns = new Map();
        this.loadCommands();
    }

    loadCommands() {
        const commandsPath = path.join(__dirname, '..', 'commands');
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            try {
                const filePath = path.join(commandsPath, file);
                delete require.cache[require.resolve(filePath)];
                const command = require(filePath);
                
                // Check for command name in data object or directly
                const commandName = command.data?.name || command.name;
                const executeFunction = command.execute;
                
                if (commandName && executeFunction) {
                    this.commands.set(commandName, command);
                    
                    // Load aliases
                    const aliases = command.data?.aliases || command.aliases;
                    if (aliases) {
                        for (const alias of aliases) {
                            this.aliases.set(alias, commandName);
                        }
                    }
                    
                    logger.info(`Loaded command: ${commandName}`);
                } else {
                    if (!commandName) {
                        logger.warn(`Command file ${file} is missing name property`);
                    }
                    if (!executeFunction) {
                        logger.warn(`Command file ${file} is missing execute function`);
                    }
                }
            } catch (error) {
                errorHandler.logError(error, { type: 'command_load', file: file });
            }
        }
    }

    async handleCommand(message, commandName, args, gameManager, commandType = 'werewolf') {
        // Move actualCommandName declaration outside try block
        let actualCommandName = commandName; // Default fallback
        
        try {
            // Check if command exists (including aliases)
            actualCommandName = this.aliases.get(commandName) || commandName;
            const command = this.commands.get(actualCommandName);
            
            if (!command) {
                const helpMessage = commandType === 'werewolf'
                    ? `❌ Perintah \`${commandName}\` tidak ditemukan. Ketik \`ww bantuan\` untuk melihat daftar perintah werewolf.`
                    : `❌ Perintah \`${commandName}\` tidak ditemukan. Ketik \`!config\` untuk melihat pengaturan moderasi.`;
                return message.reply(helpMessage);
            }

            // Check permissions
            if (command.permissions && command.permissions.length > 0) {
                const hasPermission = command.permissions.some(permission => 
                    message.member.permissions.has(permission)
                );
                
                if (!hasPermission) {
                    return message.reply('❌ Anda tidak memiliki izin untuk menggunakan perintah ini.');
                }
            }

            // Check cooldown
            if (command.cooldown) {
                const userId = message.author.id;
                const commandKey = `${actualCommandName}_${userId}`;
                const now = Date.now();
                const cooldownAmount = command.cooldown * 1000;
                
                if (this.cooldowns.has(commandKey)) {
                    const expirationTime = this.cooldowns.get(commandKey) + cooldownAmount;
                    
                    if (now < expirationTime) {
                        const timeLeft = (expirationTime - now) / 1000;
                        return message.reply(`⏰ Tunggu ${timeLeft.toFixed(1)} detik sebelum menggunakan perintah ini lagi.`);
                    }
                }
                
                this.cooldowns.set(commandKey, now);
                
                // Clean up expired cooldowns
                setTimeout(() => {
                    this.cooldowns.delete(commandKey);
                }, cooldownAmount);
            }

            // Execute command
            await command.execute(message, args, gameManager, commandType);
            
            logger.info(`Command executed: ${actualCommandName} by ${message.author.username} in ${message.guild.name}`);
            
        } catch (error) {
            const context = {
                type: 'command_execution',
                command: actualCommandName, // Now this variable is accessible
                userId: message.author.id,
                guildId: message.guild.id,
                args: args
            };
            
            errorHandler.logCommandError(error, actualCommandName, message.author.id, message.guild.id);
            
            // Create user-friendly error message
            const userMessage = errorHandler.createUserMessage(error, context);
            message.reply(userMessage);
        }
    }

    getCommand(name) {
        const actualCommandName = this.aliases.get(name) || name;
        return this.commands.get(actualCommandName);
    }

    getAllCommands() {
        return Array.from(this.commands.values());
    }

    reloadCommands() {
        this.commands.clear();
        this.aliases.clear();
        this.loadCommands();
        logger.info('Commands reloaded');
    }
}

module.exports = CommandHandler;