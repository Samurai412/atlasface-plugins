import { readFile } from 'node:fs/promises';
import { validatePluginManifest } from '../sdk/plugin-contract.mjs';

const manifestPath = process.argv[2] || 'plugins/my-plugin/manifest.json';
const raw = await readFile(manifestPath, 'utf8');
const result = validatePluginManifest(JSON.parse(raw));

if (!result.ok) {
    console.error(`Invalid plugin manifest: ${manifestPath}`);
    for (const error of result.errors) {
        console.error(`- ${error}`);
    }
    process.exit(1);
}

console.log(`Valid plugin manifest: ${result.manifest.id}@${result.manifest.version}`);
