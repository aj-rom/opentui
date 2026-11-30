import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { requireNode26 } from "../../../scripts/node26.mjs"
import { createSveltePlugin } from "./svelte-plugin.ts"

// Bundles the tests with Bun, keeps `svelte` and `@opentui/core` external, and runs them under Node with the
// Node hook, so Node resolves Svelte's client build itself. Core comes from its dist build, as in Solid's Node run.

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const workspaceRoot = resolve(packageRoot, "..", "..")
const coreRoot = resolve(packageRoot, "..", "core")
const coreDist = resolve(coreRoot, "dist")
const outDir = resolve(packageRoot, ".node-test")
const entries = [
  { source: "tests/render.test.ts", output: "tests/render.test.js" },
  { source: "tests/components.test.ts", output: "tests/components.test.js" },
  { source: "tests/hooks.test.ts", output: "tests/hooks.test.js" },
  { source: "tests/slots.test.ts", output: "tests/slots.test.js" },
  { source: "tests/scrollback.test.ts", output: "tests/scrollback.test.js" },
  { source: "../core/src/testing/bun-test-node.ts", output: "bun-test-node.js" },
]

const nodePath = requireNode26()
let exitCode = 1

try {
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  ensureCoreDist()
  writeCoreProxy()
  for (const entry of entries) await bundle(entry.source, entry.output)

  // Maps `bun:test` to core's node:test shim.
  writeFileSync(
    join(outDir, "bun-test-hook.mjs"),
    `import { registerHooks } from "node:module"\n` +
      `const url = new URL("./bun-test-node.js", import.meta.url).href\n` +
      `registerHooks({ resolve: (specifier, context, next) => ` +
      `specifier === "bun:test" ? { shortCircuit: true, url } : next(specifier, context) })\n`,
  )

  exitCode = run(nodePath, [
    "--disable-warning=ExperimentalWarning",
    "--disable-warning=SecurityWarning",
    // node:ffi needs the permission model; these grants match Solid's Node run.
    "--permission",
    `--allow-fs-read=${workspaceRoot}`,
    `--allow-fs-write=${outDir}`,
    "--allow-child-process",
    "--allow-worker",
    "--allow-ffi",
    "--experimental-ffi",
    "--import",
    "./scripts/node-hook.ts",
    "--import",
    "./.node-test/bun-test-hook.mjs",
    "--test-concurrency=1",
    "--test-timeout=30000",
    "--test",
    ...entries.filter((entry) => entry.source.startsWith("tests/")).map((entry) => `.node-test/${entry.output}`),
  ])
} finally {
  rmSync(outDir, { recursive: true, force: true })
}

process.exit(exitCode)

async function bundle(source: string, output: string): Promise<void> {
  const result = await Bun.build({
    entrypoints: [join(packageRoot, source)],
    target: "node",
    format: "esm",
    external: ["bun:test", "@opentui/core", "@opentui/core/testing", "svelte", "svelte/*"],
    plugins: [createSveltePlugin()],
  })
  if (!result.success) {
    for (const log of result.logs) console.error(log)
    throw new Error(`Failed to bundle ${source}`)
  }
  const entry = result.outputs.find((item) => item.kind === "entry-point")!
  await Bun.write(join(outDir, output), entry)
}

function ensureCoreDist(): void {
  if (existsSync(join(coreDist, "index.node.js")) && existsSync(join(coreDist, "testing.js"))) return
  if (run("bun", ["run", "build"], coreRoot) !== 0) throw new Error("Building @opentui/core failed")
}

function writeCoreProxy(): void {
  const proxyDir = join(outDir, "node_modules", "@opentui", "core")
  mkdirSync(proxyDir, { recursive: true })
  const target = (file: string) => JSON.stringify(relative(proxyDir, join(coreDist, file)).replaceAll("\\", "/"))
  writeFileSync(join(proxyDir, "index.js"), `export * from ${target("index.node.js")}\n`)
  writeFileSync(join(proxyDir, "testing.js"), `export * from ${target("testing.js")}\n`)
  writeFileSync(
    join(proxyDir, "package.json"),
    JSON.stringify({
      name: "@opentui/core",
      type: "module",
      exports: { ".": "./index.js", "./testing": "./testing.js" },
    }),
  )
}

function run(command: string, args: string[], cwd = packageRoot): number {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", timeout: 5 * 60_000 })
  if (result.error) throw result.error
  return result.status ?? 1
}
