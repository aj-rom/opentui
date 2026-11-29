import { readFileSync } from "node:fs"
import { registerHooks, stripTypeScriptTypes } from "node:module"
import { fileURLToPath } from "node:url"
import { compileSvelteComponent, compileSvelteModule } from "./svelte-compile.ts"

// Run Node with `--import @opentui/svelte/node-hook` to load Svelte's client build and compile `.svelte` files and
// `.svelte.js`/`.svelte.ts` modules.

const condition = "svelte-custom-renderer"
const componentPattern = /\.svelte$/
const modulePattern = /\.svelte\.[cm]?[jt]s$/

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.conditions.includes(condition)) return nextResolve(specifier, context)
    return nextResolve(specifier, { ...context, conditions: [...context.conditions, condition] })
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("file:")) return nextLoad(url, context)
    const path = fileURLToPath(url)
    if (componentPattern.test(path)) {
      return { format: "module", source: compileSvelteComponent(readFileSync(path, "utf8"), path), shortCircuit: true }
    }
    if (modulePattern.test(path)) {
      let source = readFileSync(path, "utf8")
      if (/\.[cm]?ts$/.test(path)) source = stripTypeScriptTypes(source)
      return { format: "module", source: compileSvelteModule(source, path), shortCircuit: true }
    }
    return nextLoad(url, context)
  },
})
