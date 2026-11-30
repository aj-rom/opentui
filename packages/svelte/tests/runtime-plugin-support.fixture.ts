// Run in a subprocess by runtime-plugin-support.test.ts: a plugin package in a node_modules folder without Svelte or
// OpenTUI installed imports both, and the host renders the plugin's component.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { ensureRuntimePluginSupport } from "@opentui/svelte/runtime-plugin-support/configure"

ensureRuntimePluginSupport()

const svelte = await import("svelte")
const opentuiSvelte = await import("@opentui/svelte")
const core = await import("@opentui/core")
;(globalThis as any).__svelteRuntimeHost__ = { svelte, opentuiSvelte, core }

const tempRoot = mkdtempSync(join(tmpdir(), "svelte-runtime-plugin-support-"))
const packageDir = join(tempRoot, "node_modules", "svelte-runtime-plugin-fixture")
mkdirSync(packageDir, { recursive: true })
writeFileSync(
  join(packageDir, "package.json"),
  JSON.stringify({ name: "svelte-runtime-plugin-fixture", private: true, type: "module", exports: "./index.js" }),
)
writeFileSync(
  join(packageDir, "index.js"),
  [
    'import { engine } from "@opentui/core"',
    'import { extend } from "@opentui/svelte"',
    'import { flushSync } from "svelte"',
    'export { default as Badge } from "./Badge.svelte"',
    "const host = globalThis.__svelteRuntimeHost__",
    "export const checks = {",
    "  core: engine === host.core.engine,",
    "  adapter: extend === host.opentuiSvelte.extend,",
    "  svelte: flushSync === host.svelte.flushSync,",
    "}",
    "",
  ].join("\n"),
)
writeFileSync(
  join(packageDir, "Badge.svelte"),
  [
    "<script>",
    '  import { useRenderer } from "@opentui/svelte"',
    "  let { label } = $props()",
    "  const renderer = useRenderer()",
    "</script>",
    "",
    "<text>{label} {renderer.width}</text>",
    "",
  ].join("\n"),
)

try {
  const plugin = await import(join(packageDir, "index.js"))
  for (const [name, same] of Object.entries(plugin.checks)) console.log(`${name}=${same}`)

  const app = await opentuiSvelte.testRender(plugin.Badge, { label: "badge" }, { width: 20, height: 2 })
  await app.renderOnce()
  console.log(`rendered=${app.captureCharFrame().includes("badge 20")}`)
  app.renderer.destroy()
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}
