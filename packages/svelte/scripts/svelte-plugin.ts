import { plugin as registerBunPlugin, type BunPlugin } from "bun"
import { readFile } from "node:fs/promises"
import { compileSvelteComponent, compileSvelteModule, svelteConditionRedirects } from "./svelte-compile.ts"

// Svelte's module compiler takes JavaScript, so `.svelte.ts` loses its types first.
const typeScript = new Bun.Transpiler({ loader: "ts" })

const sveltePluginStateKey = Symbol.for("opentui.svelte.plugin")

type GlobalSveltePluginState = typeof globalThis & { [sveltePluginStateKey]?: boolean }

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const stripQueryAndHash = (path: string) => path.replace(/[?#].*$/, "")

export function createSveltePlugin(): BunPlugin {
  const redirects = svelteConditionRedirects()
  const redirectFilter = new RegExp(`^(?:${[...redirects.keys()].map(escapeRegExp).join("|")})$`)

  return {
    name: "bun-plugin-opentui-svelte",
    setup(build) {
      build.onLoad({ filter: redirectFilter }, (args) => ({
        contents: `export * from ${JSON.stringify(redirects.get(args.path))}\n`,
        loader: "js",
      }))

      build.onLoad({ filter: /\.svelte(?:[?#].*)?$/ }, async (args) => {
        const path = stripQueryAndHash(args.path)
        return { contents: compileSvelteComponent(await readFile(path, "utf8"), path), loader: "js" }
      })

      build.onLoad({ filter: /\.svelte\.[cm]?[jt]s(?:[?#].*)?$/ }, async (args) => {
        const path = stripQueryAndHash(args.path)
        let source = await readFile(path, "utf8")
        if (/\.[cm]?ts$/.test(path)) source = typeScript.transformSync(source)
        return { contents: compileSvelteModule(source, path), loader: "js" }
      })
    },
  }
}

/** Registers the plugin once per process. Returns `false` when it was already registered. */
export function ensureSveltePlugin(): boolean {
  const state = globalThis as GlobalSveltePluginState
  if (state[sveltePluginStateKey]) return false
  registerBunPlugin(createSveltePlugin())
  state[sveltePluginStateKey] = true
  return true
}

export default createSveltePlugin
