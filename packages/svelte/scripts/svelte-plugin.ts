import { plugin as registerBunPlugin, type BunPlugin } from "bun"
import { readFile } from "node:fs/promises"
import { compileSvelteComponent, compileSvelteModule, svelteConditionRedirects } from "./svelte-compile.ts"

// Svelte's module compiler takes JavaScript, so `.svelte.ts` loses its types first.
const typeScript = new Bun.Transpiler({ loader: "ts" })

/** Maps an import in compiled code to another specifier, or `null` to keep it. */
export type ResolveImportPath = (specifier: string) => string | null

export interface CreateSveltePluginOptions {
  /**
   * Rewrites the imports of every compiled component and module, as Solid's transform does with its `resolvePath`.
   * Runtime plugin support uses it to point a plugin's `.svelte` files at the host's runtime modules.
   */
  resolvePath?: ResolveImportPath
}

const sveltePluginStateKey = Symbol.for("opentui.svelte.plugin")

interface SveltePluginState {
  installed: boolean
  resolvePath?: ResolveImportPath
}

type GlobalSveltePluginState = typeof globalThis & { [sveltePluginStateKey]?: SveltePluginState }

function pluginState(): SveltePluginState {
  const state = globalThis as GlobalSveltePluginState
  return (state[sveltePluginStateKey] ??= { installed: false })
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const stripQueryAndHash = (path: string) => path.replace(/[?#].*$/, "")

export function createSveltePlugin(options: CreateSveltePluginOptions = {}): BunPlugin {
  const redirects = svelteConditionRedirects()
  const redirectFilter = new RegExp(`^(?:${[...redirects.keys()].map(escapeRegExp).join("|")})$`)
  // The registered plugin reads the process-wide setting, so runtime plugin support can add it after the preload.
  // Core's rewriter loads only then: its module imports all of core, which a plain Bun.build does not need.
  const rewrite = async (code: string) => {
    const resolvePath = options.resolvePath ?? pluginState().resolvePath
    if (!resolvePath) return code
    const { rewriteImportSpecifiers } = await import("@opentui/core/runtime-plugin")
    return rewriteImportSpecifiers(code, resolvePath)
  }

  return {
    name: "bun-plugin-opentui-svelte",
    setup(build) {
      build.onLoad({ filter: redirectFilter }, (args) => ({
        contents: `export * from ${JSON.stringify(redirects.get(args.path))}\n`,
        loader: "js",
      }))

      build.onLoad({ filter: /\.svelte(?:[?#].*)?$/ }, async (args) => {
        const path = stripQueryAndHash(args.path)
        return { contents: await rewrite(compileSvelteComponent(await readFile(path, "utf8"), path)), loader: "js" }
      })

      build.onLoad({ filter: /\.svelte\.[cm]?[jt]s(?:[?#].*)?$/ }, async (args) => {
        const path = stripQueryAndHash(args.path)
        let source = await readFile(path, "utf8")
        if (/\.[cm]?ts$/.test(path)) source = typeScript.transformSync(source)
        return { contents: await rewrite(compileSvelteModule(source, path)), loader: "js" }
      })
    },
  }
}

/**
 * Registers the plugin once per process. Returns `false` when it was already registered. A `resolvePath` given here
 * applies to the registered plugin from then on.
 */
export function ensureSveltePlugin(options: CreateSveltePluginOptions = {}): boolean {
  const state = pluginState()
  if (options.resolvePath) state.resolvePath = options.resolvePath
  if (state.installed) return false
  registerBunPlugin(createSveltePlugin())
  state.installed = true
  return true
}

export default createSveltePlugin
