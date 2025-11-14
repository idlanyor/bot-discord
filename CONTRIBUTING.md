# 🤝 Contributing to Werewolf Discord Bot

Terima kasih atas minat Anda untuk berkontribusi pada Werewolf Discord Bot! Dokumen ini berisi panduan untuk membantu Anda berkontribusi secara efektif.

## 📋 Daftar Isi

- [Code of Conduct](#-code-of-conduct)
- [Getting Started](#-getting-started)
- [Development Setup](#-development-setup)
- [Project Structure](#-project-structure)
- [Coding Standards](#-coding-standards)
- [Testing](#-testing)
- [Submitting Changes](#-submitting-changes)
- [Bug Reports](#-bug-reports)
- [Feature Requests](#-feature-requests)

## 📜 Code of Conduct

Proyek ini mengikuti kode etik yang ramah dan inklusif. Dengan berpartisipasi, Anda diharapkan untuk menjaga standar ini:

- Gunakan bahasa yang ramah dan inklusif
- Hormati pendapat dan pengalaman yang berbeda
- Terima kritik konstruktif dengan baik
- Fokus pada apa yang terbaik untuk komunitas
- Tunjukkan empati terhadap anggota komunitas lainnya

## 🚀 Getting Started

### Prerequisites

- Node.js v16.0.0 atau lebih tinggi
- npm atau yarn
- Git
- Discord Bot Token untuk testing
- Canvas dependencies

### Fork dan Clone

1. Fork repository ini
2. Clone fork Anda:
   ```bash
   git clone https://github.com/your-username/werewolf-discord-bot.git
   cd werewolf-discord-bot
   ```
3. Tambahkan upstream remote:
   ```bash
   git remote add upstream https://github.com/original-repo/werewolf-discord-bot.git
   ```

## 🛠️ Development Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Setup Environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` dengan token bot testing Anda.

3. **Install Canvas Dependencies** (Linux/Ubuntu)
   ```bash
   sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

## 📁 Project Structure

```
werewolf-discord-bot/
├── commands/           # Command handlers
│   ├── game/          # Game-related commands
│   ├── admin/         # Admin commands
│   └── utility/       # Utility commands
├── events/            # Discord event handlers
├── game/              # Game logic
│   ├── roles/         # Role implementations
│   ├── phases/        # Game phase logic
│   └── WerewolfGame.js # Main game class
├── utils/             # Utility modules
│   ├── CommandHandler.js
│   ├── GameManager.js
│   ├── ErrorHandler.js
│   └── ImageGenerator.js
├── logs/              # Log files
├── assets/            # Static assets
└── config/            # Configuration files
```

### Key Files

- `index.js`: Entry point aplikasi
- `game/WerewolfGame.js`: Logic utama permainan
- `utils/GameManager.js`: Manajemen multiple games
- `utils/CommandHandler.js`: Handler untuk commands
- `utils/ErrorHandler.js`: Sistem error handling
- `utils/ImageGenerator.js`: Generator gambar Canvas

## 📝 Coding Standards

### JavaScript Style Guide

- Gunakan ES6+ features
- Indent dengan 4 spaces
- Gunakan semicolons
- Prefer `const` dan `let` over `var`
- Gunakan template literals untuk string interpolation

### Naming Conventions

- **Variables & Functions**: camelCase (`playerCount`, `handleVote`)
- **Classes**: PascalCase (`WerewolfGame`, `RoleManager`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_PLAYERS`, `GAME_PHASES`)
- **Files**: PascalCase untuk classes, camelCase untuk utilities

### Comments

- Gunakan Bahasa Indonesia untuk comments
- JSDoc untuk function documentation:
  ```javascript
  /**
   * Memulai fase voting dalam permainan
   * @param {number} duration - Durasi voting dalam milidetik
   * @returns {Promise<void>}
   */
  async startVotingPhase(duration) {
      // Implementation
  }
  ```

### Error Handling

- Selalu gunakan `ErrorHandler` untuk logging errors
- Provide meaningful error messages dalam Bahasa Indonesia
- Handle async errors dengan proper try-catch

```javascript
try {
    await someAsyncOperation();
} catch (error) {
    errorHandler.logError(error, {
        type: 'game_error',
        context: 'voting_phase',
        gameId: this.id
    });
    throw error;
}
```

### Discord.js Best Practices

- Gunakan interaction replies untuk commands
- Handle rate limits properly
- Cache data when appropriate
- Use proper permission checks

## 🧪 Testing

### Manual Testing

1. Test di Discord server development
2. Test semua commands dan edge cases
3. Test dengan multiple players
4. Test error scenarios

### Testing Checklist

- [ ] Bot dapat connect ke Discord
- [ ] Semua commands berfungsi
- [ ] Game flow berjalan normal
- [ ] Error handling bekerja
- [ ] Images generate correctly
- [ ] Permissions berfungsi
- [ ] Multi-server support

## 📤 Submitting Changes

### Branch Naming

- `feature/nama-fitur`: Fitur baru
- `fix/nama-bug`: Bug fixes
- `docs/update-readme`: Documentation updates
- `refactor/component-name`: Code refactoring

### Commit Messages

Gunakan format conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Contoh:
```
feat(game): add necromancer role with revive ability

Implement necromancer role that can revive one dead player per game.
Includes role assignment, night action handling, and win condition checks.

Closes #123
```

Types:
- `feat`: Fitur baru
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting, missing semicolons, etc
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

### Pull Request Process

1. **Update Branch**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Create Pull Request**
   - Gunakan template PR yang disediakan
   - Berikan deskripsi yang jelas
   - Link ke issues yang terkait
   - Tambahkan screenshots jika perlu

3. **PR Template**
   ```markdown
   ## Description
   Brief description of changes

   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change
   - [ ] Documentation update

   ## Testing
   - [ ] Tested manually
   - [ ] All commands work
   - [ ] No breaking changes

   ## Screenshots
   (if applicable)

   ## Related Issues
   Closes #123
   ```

4. **Review Process**
   - Maintainer akan review dalam 48 jam
   - Address feedback yang diberikan
   - Ensure CI passes
   - Squash commits jika diminta

## 🐛 Bug Reports

### Before Reporting

1. Check existing issues
2. Test dengan bot version terbaru
3. Reproduce bug secara konsisten

### Bug Report Template

```markdown
**Describe the Bug**
A clear description of what the bug is.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected Behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment:**
- OS: [e.g. Ubuntu 20.04]
- Node.js version: [e.g. 16.14.0]
- Bot version: [e.g. 1.0.0]

**Additional Context**
Any other context about the problem.

**Logs**
Relevant error logs if available.
```

## 💡 Feature Requests

### Before Requesting

1. Check existing feature requests
2. Consider if it fits project scope
3. Think about implementation complexity

### Feature Request Template

```markdown
**Is your feature request related to a problem?**
A clear description of what the problem is.

**Describe the solution you'd like**
A clear description of what you want to happen.

**Describe alternatives you've considered**
Other solutions you've considered.

**Additional context**
Any other context or screenshots about the feature request.

**Implementation Ideas**
If you have ideas about how to implement this.
```

## 🏷️ Labels

- `bug`: Something isn't working
- `enhancement`: New feature or request
- `documentation`: Improvements or additions to docs
- `good first issue`: Good for newcomers
- `help wanted`: Extra attention is needed
- `question`: Further information is requested
- `wontfix`: This will not be worked on

## 🎯 Areas for Contribution

### High Priority
- Bug fixes
- Performance improvements
- Documentation improvements
- Test coverage

### Medium Priority
- New game roles
- UI/UX improvements
- Additional commands
- Localization

### Low Priority
- Code refactoring
- Developer tools
- Advanced features

## 📞 Getting Help

- **Discord**: Join our development Discord server
- **Issues**: Create an issue for bugs or questions
- **Discussions**: Use GitHub Discussions for general questions

## 🙏 Recognition

Contributors akan diakui dalam:
- README.md contributors section
- Release notes
- Discord server special role

Terima kasih atas kontribusi Anda! 🎉