import { readFileSync, realpathSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { compile, compileModule, parse } from "svelte/compiler"

// Shared by the Bun plugin and the Node hook, so it uses only Node APIs.

export const customRendererModule = "@opentui/svelte/renderer"

export function compileSvelteComponent(source: string, filename: string): string {
  return compile(adaptMarkup(source, filename), {
    filename,
    generate: "client",
    css: "external",
    experimental: { customRenderer: customRendererModule },
  }).js.code
}

/** Compiles a `.svelte.js` module, or a `.svelte.ts` module whose types the caller has stripped. */
export function compileSvelteModule(source: string, filename: string): string {
  return compileModule(source, { filename, generate: "client" }).js.code
}

type AstNode = { type: string; start: number; end: number; [key: string]: unknown }
type Edit = { start: number; end: number; text: string }

/**
 * Rewrites markup where Svelte's DOM semantics differ from a terminal's:
 * - A bare attribute on a lowercase element (`<box border>`) is `""` in Svelte and `true` in JSX. It becomes
 *   `border={true}`, so it means what it means in the Solid and React adapters.
 * - The DOM collapses whitespace in text with CSS and a terminal does not, so a whitespace run in markup text that
 *   contains a newline becomes one space. Expressions such as `{content}` keep their newlines.
 */
function adaptMarkup(source: string, filename: string): string {
  const edits: Edit[] = []

  const visit = (node: unknown): void => {
    if (!node || typeof node !== "object") return
    if (Array.isArray(node)) {
      for (const child of node) visit(child)
      return
    }
    const astNode = node as AstNode
    if (astNode.type === "Text") {
      const raw = source.slice(astNode.start, astNode.end)
      const collapsed = raw.replace(/[ \t\r]*\n\s*/g, " ")
      if (collapsed !== raw) edits.push({ start: astNode.start, end: astNode.end, text: collapsed })
      return
    }
    if (astNode.type === "RegularElement") {
      for (const attribute of astNode.attributes as AstNode[]) {
        if (attribute.type === "Attribute" && attribute.value === true) {
          edits.push({ start: attribute.start, end: attribute.end, text: `${attribute.name}={true}` })
        }
      }
    }
    // Attribute values hold Text nodes too; only text in fragments is markup text.
    for (const [key, value] of Object.entries(astNode)) {
      if (key !== "attributes" && key !== "metadata") visit(value)
    }
  }

  visit(parse(source, { filename, modern: true }).fragment)

  let adapted = source
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    adapted = adapted.slice(0, edit.start) + edit.text + adapted.slice(edit.end)
  }
  return adapted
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
