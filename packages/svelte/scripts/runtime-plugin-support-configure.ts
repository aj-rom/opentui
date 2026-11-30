import { isCoreRuntimeModuleSpecifier, runtimeModuleIdForSpecifier } from "@opentui/core/runtime-plugin"
import {
  ensureRuntimePluginSupport as ensureCoreRuntimePluginSupport,
  type CreateRuntimePluginOptions,
  type RuntimeModuleEntry,
} from "@opentui/core/runtime-plugin-support/configure"
import { ensureSveltePlugin } from "./svelte-plugin.ts"

// Lets runtime plugins, loaded from a node_modules folder without Svelte or OpenTUI installed, share the host's
// modules. Compiled components compare the renderer they import with the active one, and Svelte keeps its reactive
// state in its client runtime, so a plugin must use the host's copies of both.

export type SvelteRuntimePluginSupportOptions = CreateRuntimePluginOptions

const runtimeSpecifiers = [
  "@opentui/svelte",
  "@opentui/svelte/components",
  "@opentui/svelte/renderer",
  "svelte",
  // Compiled components import these.
  "svelte/internal/client",
  "svelte/internal/disclose-version",
  "svelte/internal/flags/custom-renderer",
  "svelte/attachments",
  "svelte/easing",
  "svelte/events",
  // Not svelte/motion: it reads window.matchMedia as it loads, and a terminal has no window.
  "svelte/reactivity",
  "svelte/store",
]

// The modules load here, after the plugin that selects Svelte's client build is registered and before core's runtime
// plugin is. Static imports would load first, and the server build with them. Loaders would load under the runtime
// plugin, which maps each bare specifier back to its own loader.
ensureSveltePlugin()
const defaultRuntimeModules: Record<string, RuntimeModuleEntry> = Object.fromEntries(
  await Promise.all(runtimeSpecifiers.map(async (specifier) => [specifier, await import(specifier)] as const)),
)

/**
 * Installs the Svelte compile plugin and core's runtime plugin, with Svelte's modules added to core's. Calls after the
 * first must be compatible with it, as core's are.
 */
export function ensureRuntimePluginSupport(options: SvelteRuntimePluginSupportOptions = {}): boolean {
  const additional = { ...defaultRuntimeModules, ...options.additional }
  ensureSveltePlugin({
    resolvePath: (specifier) =>
      isCoreRuntimeModuleSpecifier(specifier) || specifier in additional
        ? runtimeModuleIdForSpecifier(specifier)
        : null,
  })
  return ensureCoreRuntimePluginSupport({ ...options, additional })
}
