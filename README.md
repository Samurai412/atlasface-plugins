# ATLAS Face — Community Plugins

Official community plugins repository for [ATLAS Face](https://github.com/Samurai412/atlasface), the learning app for a new era of thinkers.

## 📦 Available Plugins

| Plugin | Category | Status | Description |
|--------|----------|--------|-------------|
| [Pomodoro Focus Timer](plugins/pomodoro-timer/) | productivity | ✅ Published | Pomodoro technique timer with work/break cycles and session tracking |
| Flashcard Themes | lesson | 🔜 Planned | Custom visual themes for flashcards |
| Advanced Study Statistics | visualization | 🔜 Planned | Deep analytics on study habits |
| Collaborative Decks | service | 🔜 Planned | Share flashcard decks with study groups |
| AI Mnemonic Generator | lesson | 🔜 Planned | AI-generated memory techniques |

## 🚀 Installing Plugins

1. Open ATLAS Face
2. Click the **puzzle piece** icon in the sidebar (Plugin Marketplace)
3. Browse the **Community** tab
4. Click **Install** on any plugin

Or manually:
1. Download the plugin folder from this repo
2. Copy it to your ATLAS Face community-plugins directory
3. Restart the app

## 🔧 Creating Your Own Plugin

This repository is the public home for plugin authors. You do **not** need the ATLAS Face app source to build a plugin.

Use:

- [`sdk/plugin-api.d.ts`](sdk/plugin-api.d.ts) for the public `PluginContext` and manifest types
- [`sdk/plugin-contract.mjs`](sdk/plugin-contract.mjs) to validate manifests in local tooling or CI
- [`_template/`](_template/) as the starter plugin
- The full [Plugin Development Guide](https://github.com/Samurai412/studyworld/blob/master/PLUGIN_DEVELOPMENT.md) for deeper runtime notes

Community plugins must declare every capability they use in `manifest.json`. Missing permissions fail closed in supported ATLAS Face versions.

Community plugins must declare every capability they use in `manifest.json`. Missing permissions fail closed in supported ATLAS Face versions.

### Quick Start

```bash
# 1. Clone this repo
git clone https://github.com/Resistance-Labs-Tech/atlasface-plugins.git
cd atlasface-plugins

# 2. Copy the template
cp -r _template plugins/my-plugin

# 3. Edit manifest.json and plugin.js
# 4. Optional: validate your manifest
node scripts/validate-manifest.mjs plugins/my-plugin/manifest.json

# 5. Submit a PR!
```

### Plugin Structure

```
plugins/my-plugin/
├── manifest.json    # Plugin metadata
├── plugin.js        # Main entry point (activate/deactivate)
├── styles.css       # Optional styles
└── README.md        # Plugin documentation
```

### manifest.json

```json
{
    "id": "my-plugin",
    "apiVersion": 1,
    "name": "My Plugin",
    "description": "What it does",
    "version": "1.0.0",
    "author": "Your Name",
    "category": "productivity",
    "icon": "fa-puzzle-piece",
    "featureIds": ["myPlugin"],
    "permissions": ["ui:sidebar", "commands:register"],
    "minAppVersion": "0.1.0"
}
```

## 📋 Plugin Categories

- **sidebar** — Adds a sidebar panel or quick action
- **lesson** — Enhances the card/lesson experience
- **modal** — Adds a new modal/overlay
- **visualization** — Charts, graphs, data views
- **productivity** — Timers, planners, focus tools
- **service** — Backend integrations, sync, sharing

## 🤝 Contributing

1. Fork this repository
2. Create your plugin in `plugins/your-plugin-name/`
3. Include a `manifest.json`, `plugin.js`, and `README.md`
4. Test your plugin locally with ATLAS Face
5. Submit a Pull Request

### Guidelines

- Keep plugins self-contained (no external dependencies unless necessary)
- Use the `ctx` (PluginContext) API for all app interactions
- Clean up in `deactivate()` — remove DOM elements, clear timers, etc.
- Follow the existing code style
- Include a README with usage instructions

## 📄 License

Community plugins are individually licensed by their authors. The catalog infrastructure is MIT licensed.
