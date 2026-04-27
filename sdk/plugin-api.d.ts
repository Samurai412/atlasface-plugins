export type PluginCategory =
  | 'sidebar'
  | 'lesson'
  | 'modal'
  | 'service'
  | 'visualization'
  | 'productivity';

export type PluginPermission =
  | 'app:read'
  | 'cards:read'
  | 'cards:write'
  | 'courses:read'
  | 'courses:write'
  | 'ui:sidebar'
  | 'ui:toolbar'
  | 'ui:modal'
  | 'commands:register'
  | 'keybinds:register'
  | 'storage:local'
  | 'network:fetch'
  | 'ai:use'
  | 'ipc:limited';

export interface PluginManifest {
  apiVersion: 1;
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  category: PluginCategory;
  icon?: string;
  featureIds: string[];
  permissions?: PluginPermission[];
  minAppVersion?: string;
  dependencies?: string[];
  repository?: string;
  downloadUrl?: string;
  stylesUrl?: string;
  manifestUrl?: string;
  readmeUrl?: string;
}

export interface PluginContext {
  apiVersion: 1;
  pluginId: string;
  manifest: Readonly<PluginManifest>;
  permissions: readonly PluginPermission[];
  hasPermission(permission: PluginPermission): boolean;
  state: unknown;
  services: Record<string, unknown>;
  getPlugin<T = unknown>(id: string): T | null;
  on(event: string, handler: (data: unknown) => void): () => void;
  off(event: string, handler: (data: unknown) => void): void;
  emit(event: string, data?: unknown): void;
  dispose(cleanup: () => void): () => void;
  setTimeout(handler: () => void, timeout: number): number;
  setInterval(handler: () => void, timeout: number): number;
  getContainer(): HTMLElement | null;
  addSidebarButton(options: {
    icon?: string;
    label: string;
    title?: string;
    onClick: (event: MouseEvent) => void;
  }): HTMLButtonElement | null;
  addToolbarButton(options: {
    icon?: string;
    label: string;
    title?: string;
    onClick: (event: MouseEvent) => void;
  }): void;
  registerKeybind(keys: string, handler: (event: KeyboardEvent) => void, description?: string): EventListener;
  showToast(message: string, type?: 'info' | 'success' | 'error' | 'warning', duration?: number): void;
  showModal(content: HTMLElement, opts?: { className?: string }): { overlay: HTMLElement; close: () => void };
  insertIntoSlot(slot: 'header' | 'sidebar-footer' | 'main-toolbar', element: HTMLElement): void;
  registerCommand(command: {
    id: string;
    title: string;
    subtitle?: string;
    icon?: string;
    shortcut?: string;
    group?: string;
    action: () => void;
  }): void;
}

export interface PluginModule {
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
  onAppReady?(): void | Promise<void>;
  api?: Record<string, unknown>;
}
