export const PLUGIN_API_VERSION = 1;

export const PLUGIN_CATEGORIES = Object.freeze([
    'sidebar',
    'lesson',
    'modal',
    'service',
    'visualization',
    'productivity',
]);

export const PLUGIN_PERMISSIONS = Object.freeze([
    'app:read',
    'cards:read',
    'cards:write',
    'courses:read',
    'courses:write',
    'ui:sidebar',
    'ui:toolbar',
    'ui:modal',
    'commands:register',
    'keybinds:register',
    'storage:local',
    'network:fetch',
    'ai:use',
    'ipc:limited',
]);

const PLUGIN_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
const FEATURE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const SEMVERISH_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

function asString(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function uniqueStrings(values) {
    if (!Array.isArray(values)) return [];
    return Array.from(new Set(values.map(asString).filter(Boolean)));
}

export function normalizePluginManifest(rawManifest = {}) {
    const id = asString(rawManifest.id);
    const featureIds = uniqueStrings(rawManifest.featureIds).length > 0
        ? uniqueStrings(rawManifest.featureIds)
        : [id].filter(Boolean);

    return {
        apiVersion: Number(rawManifest.apiVersion || PLUGIN_API_VERSION),
        id,
        name: asString(rawManifest.name) || id,
        description: asString(rawManifest.description),
        version: asString(rawManifest.version),
        author: asString(rawManifest.author),
        repository: asString(rawManifest.repository),
        downloadUrl: asString(rawManifest.downloadUrl),
        packageUrl: asString(rawManifest.packageUrl),
        stylesUrl: asString(rawManifest.stylesUrl),
        manifestUrl: asString(rawManifest.manifestUrl),
        readmeUrl: asString(rawManifest.readmeUrl),
        category: asString(rawManifest.category) || 'productivity',
        icon: asString(rawManifest.icon),
        featureIds,
        minAppVersion: asString(rawManifest.minAppVersion),
        dependencies: uniqueStrings(rawManifest.dependencies),
        permissions: uniqueStrings(rawManifest.permissions),
        tags: uniqueStrings(rawManifest.tags),
        status: asString(rawManifest.status) || 'published',
    };
}

export function validatePluginManifest(rawManifest = {}) {
    const manifest = normalizePluginManifest(rawManifest);
    const errors = [];

    if (!PLUGIN_ID_PATTERN.test(manifest.id)) {
        errors.push('id must be kebab-case, 2-64 chars, and contain only lowercase letters, numbers, and hyphens');
    }
    if (!manifest.name) errors.push('name is required');
    if (!manifest.description) errors.push('description is required');
    if (!SEMVERISH_PATTERN.test(manifest.version)) errors.push('version must be semver-like, for example 1.0.0');
    if (!manifest.author) errors.push('author is required');
    if (!PLUGIN_CATEGORIES.includes(manifest.category)) {
        errors.push(`category must be one of: ${PLUGIN_CATEGORIES.join(', ')}`);
    }
    for (const featureId of manifest.featureIds) {
        if (!FEATURE_ID_PATTERN.test(featureId)) {
            errors.push(`featureId "${featureId}" must contain only letters, numbers, underscores, or hyphens`);
        }
    }
    for (const permission of manifest.permissions) {
        if (!PLUGIN_PERMISSIONS.includes(permission)) {
            errors.push(`permission "${permission}" is not recognized`);
        }
    }
    if (manifest.apiVersion > PLUGIN_API_VERSION) {
        errors.push(`apiVersion ${manifest.apiVersion} is newer than supported apiVersion ${PLUGIN_API_VERSION}`);
    }

    return {
        ok: errors.length === 0,
        manifest,
        errors,
    };
}

export function summarizePluginPermissions(permissions = []) {
    const normalized = uniqueStrings(permissions);
    if (normalized.length === 0) return 'No elevated permissions requested';
    return normalized.join(', ');
}
