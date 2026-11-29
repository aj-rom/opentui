import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import { fileURLToPath } from "node:url"
import { compileSvelteComponent } from "./svelte-compile.ts"

// Run Node with `--import @opentui/svelte/node-hook` to load Svelte's client build and compile `.svelte` files.

const condition = "svelte-custom-renderer"

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.conditions.includes(condition)) return nextResolve(specifier, context)
    return nextResolve(specifier, { ...context, conditions: [...context.conditions, condition] })
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("file:") || !/\.svelte(?:[?#].*)?$/.test(url)) return nextLoad(url, context)
    const path = fileURLToPath(url)
    return { format: "module", source: compileSvelteComponent(readFileSync(path, "utf8"), path), shortCircuit: true }
  },
})
