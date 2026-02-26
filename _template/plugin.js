/**
 * Plugin Template
 * ===============
 * Copy this folder to create a new plugin.
 * See docs/PLUGIN_DEVELOPMENT.md for the full guide.
 */

/**
 * Called when the plugin loads (feature is enabled).
 * @param {Object} ctx - Plugin context with state, services, events, DOM container
 */
export async function activate(ctx) {
    console.log(`[${ctx.pluginId}] Activating...`);

    const container = ctx.getContainer();
    if (container) {
        container.innerHTML = `
            <button class="sidebar-action-btn" title="My Plugin">
                <i class="fa fa-puzzle-piece" aria-hidden="true"></i>
                <span class="sidebar-action-label">Plugin</span>
            </button>
        `;
    }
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
