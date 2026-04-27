/**
 * Plugin Template
 * ===============
 * Copy this folder to create a new plugin.
 * See README.md and sdk/plugin-api.d.ts in this repository for the public API.
 */

/**
 * Called when the plugin loads (feature is enabled).
 * @param {import('../sdk/plugin-api').PluginContext} ctx
 */
export async function activate(ctx) {
    console.log(`[${ctx.pluginId}] Activating...`);

    ctx.addSidebarButton({
        label: 'My Plugin',
        title: 'My Plugin',
        onClick: () => ctx.showToast('Hello from My Plugin', 'info'),
    });

    ctx.registerCommand({
        id: 'my-action',
        title: 'Run My Plugin Action',
        group: 'Plugins',
        action: () => ctx.showToast('Command executed', 'success'),
    });

    ctx.on('app:ready', () => {
        console.log('[MyPlugin] App ready event received');
    });
}

/**
 * Called when the plugin unloads (feature is disabled).
 */
export function deactivate() {
    console.log('[MyPlugin] Deactivating...');
}

/**
 * Called after the full app has finished initializing.
 */
export function onAppReady() {
    console.log('[MyPlugin] App is fully ready');
}

/**
 * Public API other plugins can access
 */
export const api = {};
