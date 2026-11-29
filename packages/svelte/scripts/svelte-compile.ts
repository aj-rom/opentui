import { readFileSync, realpathSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { compile } from "svelte/compiler"

// Shared by the Bun plugin and the Node hook, so it uses only Node APIs.

export const customRendererModule = "@opentui/svelte/renderer"

export function compileSvelteComponent(source: string, filename: string): string {
  return compile(source, {
    filename,
    generate: "client",
    css: "external",
    experimental: { customRenderer: customRendererModule },
  }).js.code
}

/**
 * Maps each Svelte entry file that a runtime picks without the `svelte-custom-renderer` condition to the file the
 * condition selects. Bun has no runtime option for the condition, so its plugin swaps these files on load.
 */
export function svelteConditionRedirects(): Map<string, string> {
  const packageJsonPath = realpathSync(createRequire(import.meta.url).resolve("svelte/package.json"))
  const root = dirname(packageJsonPath)
  const { exports } = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
    exports: Record<string, string | Record<string, string>>
  }

  const redirects = new Map<string, string>()
  for (const entry of Object.values(exports)) {
    if (typeof entry !== "object") continue
    const target = entry["svelte-custom-renderer"]
    if (!target) continue
    for (const condition of ["default", "worker"]) {
      const source = entry[condition]
      if (source && source !== target) redirects.set(join(root, source), join(root, target))
    }
  }

  if (redirects.size === 0) {
    throw new Error("[@opentui/svelte] This svelte version has no `svelte-custom-renderer` entries")
  }
  return redirects
}
