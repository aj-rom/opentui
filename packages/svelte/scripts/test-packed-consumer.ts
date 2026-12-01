/**
 * Smoke-tests the packed npm consumer contract for `@opentui/svelte`, as Solid's script does for `@opentui/solid`.
 *
 * It packs this package, core and the native package for this platform, installs them into a fresh project, and
 * checks that:
 * - a consumer's `.svelte` app, using the components and a hook, renders under Bun with the preload and under Node
 *   with the Node hook, both from `node_modules`
 * - the Bun-only entry points fail under Node with their explanatory error
 * - the published `.svelte.d.ts` types check a consumer's props with plain `tsc`
 *
 * Packages are installed with `bun install --prefer-offline`, so they come from Bun's cache when it has them.
 */

import { spawnSync, type SpawnSyncReturns } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { requireNode26 } from "../../../scripts/node26.mjs"

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const coreRootDir = resolve(rootDir, "..", "core")
const keepTemp = process.argv.includes("--keep-temp")
const skipBuild = process.argv.includes("--skip-build")
const nodePath = requireNode26()
const timeout = 5 * 60_000

const packageJson = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8"))
const corePackageJson = JSON.parse(readFileSync(join(coreRootDir, "package.json"), "utf8"))
const nativePackageName = `${corePackageJson.name}-${process.platform}-${process.arch}`
const nativePackageDir = join(coreRootDir, "node_modules", nativePackageName)

function run(command: string, args: string[], cwd: string, options: { expectFailure?: boolean } = {}): string {
  const result: SpawnSyncReturns<Buffer> = spawnSync(command, args, { cwd, stdio: "pipe", timeout })
  if (result.error) throw result.error
  const output = `${result.stdout.toString("utf8")}\n${result.stderr.toString("utf8")}`
  const failed = result.status !== 0
  if (failed !== Boolean(options.expectFailure)) {
    throw new Error(`${command} ${args.join(" ")} ${failed ? "failed" : "succeeded unexpectedly"}:\n${output}`)
  }
  return output
}

function pack(packageDir: string, packDir: string): string {
  // npm prints notices on stderr and the tarball name last on stdout.
  const result = spawnSync("npm", ["pack", "--pack-destination", packDir], { cwd: packageDir, stdio: "pipe", timeout })
  if (result.status !== 0) throw new Error(`npm pack failed in ${packageDir}:\n${result.stderr.toString("utf8")}`)
  return join(packDir, result.stdout.toString("utf8").trim().split(/\r?\n/).at(-1)!)
}

if (!skipBuild) {
  run("bun", ["run", "build"], rootDir)
}
for (const dir of [join(rootDir, "dist"), join(coreRootDir, "dist"), nativePackageDir]) {
  if (!existsSync(dir)) throw new Error(`Missing ${dir}. Run bun run build first.`)
}

const tempDir = realpathSync(mkdtempSync(join(tmpdir(), "opentui-svelte-dist-")))
try {
  const svelteTarball = pack(join(rootDir, "dist"), tempDir)
  const coreTarball = pack(join(coreRootDir, "dist"), tempDir)
  const nativeTarball = pack(nativePackageDir, tempDir)
  const appDir = join(tempDir, "app")
  const file = (path: string) => `file:${path}`

  run("mkdir", ["-p", appDir], tempDir)
  writeFileSync(
    join(appDir, "package.json"),
    JSON.stringify(
      {
        name: "opentui-svelte-dist-consumer",
        private: true,
        type: "module",
        dependencies: {
          [packageJson.name]: file(svelteTarball),
          [corePackageJson.name]: file(coreTarball),
          [nativePackageName]: file(nativeTarball),
          svelte: packageJson.devDependencies.svelte,
          typescript: packageJson.devDependencies.typescript,
        },
        // The packed manifests pin core by version; keep every copy on the local tarballs.
        overrides: { [corePackageJson.name]: file(coreTarball), [nativePackageName]: file(nativeTarball) },
      },
      null,
      2,
    ),
  )

  writeFileSync(
    join(appDir, "App.svelte"),
    `<script lang="ts">
  import { useTerminalDimensions } from "@opentui/svelte"
  import { Box, Text } from "@opentui/svelte/components"

  const size = useTerminalDimensions()
  let count = $state(1)
  export const increment = () => count++
</script>

<Box style={{ border: true, width: 24, height: 3 }}>
  <Text>count {count} at {size.width}</Text>
</Box>
`,
  )
  // Shared by the Bun and Node runs; it imports App.svelte, which each runtime compiles from node_modules' tooling.
  writeFileSync(
    join(appDir, "main.js"),
    `import { flushSync } from "svelte"
import { testRender } from "@opentui/svelte"
import App from "./App.svelte"

const app = await testRender(App, {}, { width: 30, height: 4 })
app.exports.increment()
flushSync()
await app.renderOnce()
const frame = app.captureCharFrame()
app.renderer.destroy()
if (!frame.includes("count 2 at 30") || !frame.includes("┌")) {
  console.error(frame)
  process.exit(1)
}
console.log("rendered")
`,
  )
  writeFileSync(join(appDir, "bunfig.toml"), `preload = ["${packageJson.name}/preload"]\n`)
  writeFileSync(
    join(appDir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ESNext",
        module: "NodeNext",
        moduleResolution: "NodeNext",
        noEmit: true,
        strict: true,
        skipLibCheck: true,
        types: [],
      },
      include: ["types.ts"],
    }),
  )
  writeFileSync(
    join(appDir, "types.ts"),
    `import type { ComponentProps } from "svelte"
import type { BoxRenderable } from "@opentui/core"
import { Box, Input } from "@opentui/svelte/components"
import { render, useKeyboard } from "@opentui/svelte"

export const box: ComponentProps<typeof Box> = { width: 3, border: true, style: { flexDirection: "column" } }
export const input: ComponentProps<typeof Input> = { value: "", focused: true, onInput: (value: string) => value.length }
// @ts-expect-error width takes a number, a percentage or "auto"
export const wrongBox: ComponentProps<typeof Box> = { width: true }
export const ref: BoxRenderable | undefined = box.ref
export { render, useKeyboard }
`,
  )

  const install = run("bun", ["install", "--prefer-offline", "--ignore-scripts"], appDir)
  console.log(install.trim().split("\n").at(-1))

  console.log("Bun:", run("bun", ["main.js"], appDir).trim())

  // The command the README gives, so the documented flags are the tested ones.
  const nodeRun = [
    "--disable-warning=ExperimentalWarning",
    "--experimental-ffi",
    "--import",
    `${packageJson.name}/node-hook`,
  ]
  console.log("Node:", run(nodePath, [...nodeRun, "main.js"], appDir).trim())

  for (const specifier of [
    `${packageJson.name}/preload`,
    `${packageJson.name}/bun-plugin`,
    `${packageJson.name}/runtime-plugin-support`,
    `${packageJson.name}/runtime-plugin-support/configure`,
  ]) {
    const output = run(nodePath, ["--input-type=module", "-e", `await import(${JSON.stringify(specifier)})`], appDir, {
      expectFailure: true,
    })
    if (!output.includes(`${specifier} is Bun-only`))
      throw new Error(`${specifier} failed without its message:\n${output}`)
  }
  console.log("Node: Bun-only entry points report their error")

  run(join(appDir, "node_modules", ".bin", "tsc"), ["--noEmit", "-p", "tsconfig.json"], appDir)
  console.log("tsc: published component types check consumer props")
} finally {
  if (keepTemp) console.log("Kept", tempDir)
  else rmSync(tempDir, { recursive: true, force: true })
}
