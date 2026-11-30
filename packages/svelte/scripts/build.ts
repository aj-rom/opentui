import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"
import { emitDts } from "svelte2tsx"
import ts from "typescript"

// `packages/svelte/package.json` is the workspace manifest. This build writes `dist/package.json`, the published one.
//
// The build keeps one output file per source file instead of bundling. Compiled components import
// `@opentui/svelte/renderer`, so a bundled copy of the renderer would be a second renderer object, and Svelte would
// treat every component as a crossing between two renderers. `.svelte` files and `.svelte.ts` modules ship for the
// consumer's compiler, as svelte-package ships them, with TypeScript stripped from the modules.

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const distDir = join(rootDir, "dist")
const licensePath = resolve(rootDir, "../../LICENSE")
const isCi = process.argv.includes("--ci")
const packageJson = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8"))

const entryScripts = [
  "svelte-compile.ts",
  "svelte-plugin.ts",
  "preload.ts",
  "node-hook.ts",
  "runtime-plugin-support.ts",
  "runtime-plugin-support-configure.ts",
].map((name) => `scripts/${name}`)

function sourceFiles(dir: string): string[] {
  return readdirSync(join(rootDir, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`
    return entry.isDirectory() ? sourceFiles(path) : [path]
  })
}

function transpile(source: string): void {
  const output = join(distDir, source.replace(/\.ts$/, ".js"))
  const result = ts.transpileModule(readFileSync(join(rootDir, source), "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      rewriteRelativeImportExtensions: true,
    },
    fileName: join(rootDir, source),
  })
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, result.outputText)
}

function copy(source: string): void {
  const output = join(distDir, source)
  mkdirSync(dirname(output), { recursive: true })
  copyFileSync(join(rootDir, source), output)
}

/** Bun-only entry points resolve here under Node, and fail with a clear message instead of a missing `bun` import. */
function writeBunOnlyStub(output: string, specifier: string, exportNames: string[]): void {
  const message = `${specifier} is Bun-only. Under Node, run with --import @opentui/svelte/node-hook instead.`
  const exports = exportNames.map((name) => `export function ${name}() {\n  return unavailable()\n}\n`).join("\n")
  writeFileSync(
    join(distDir, output),
    `function unavailable() {\n  throw new Error(${JSON.stringify(message)})\n}\n\n${exports}\nexport default unavailable\n\nunavailable()\n`,
  )
}

console.log("Building @opentui/svelte...")
rmSync(distDir, { recursive: true, force: true })
mkdirSync(distDir, { recursive: true })

const librarySources = ["index.ts", ...sourceFiles("src"), ...entryScripts]
for (const source of librarySources) {
  if (source.endsWith(".d.ts") || source.endsWith(".svelte")) copy(source)
  else if (source.endsWith(".ts")) transpile(source)
}

console.log("Generating TypeScript declarations...")
// The type checks and declarations read core's declarations, so they must match core's source.
const coreBuild = spawnSync("bun", ["run", "build:lib"], { cwd: resolve(rootDir, "../core"), stdio: "inherit" })
if (coreBuild.status !== 0) throw new Error("Building @opentui/core failed")

try {
  await emitDts({
    libRoot: rootDir,
    declarationDir: distDir,
    tsconfig: join(rootDir, "tsconfig.build.json"),
    svelteShimsPath: createRequire(import.meta.url).resolve("svelte2tsx/svelte-shims-v4.d.ts"),
  })
} catch (error) {
  if (isCi) throw error
  console.warn("Warning: TypeScript declaration generation failed:", error)
}

// TypeScript writes the element-type reference relative to the source tree; the copy in dist sits beside index.d.ts.
const indexTypes = join(distDir, "index.d.ts")
const sourceReference = '/// <reference path="../src/elements.d.ts" preserve="true" />'
if (existsSync(indexTypes)) {
  const indexTypesText = readFileSync(indexTypes, "utf8")
  if (!indexTypesText.includes(sourceReference)) throw new Error("index.d.ts lost its reference to src/elements.d.ts")
  writeFileSync(indexTypes, indexTypesText.replace(sourceReference, sourceReference.replace("../src/", "./src/")))
}

// TypeScript's NodeNext resolution looks up `Box.svelte` as `Box.d.svelte.ts`; bundler resolution and svelte-check
// use svelte-package's `Box.svelte.d.ts`. Writing both types components in either kind of project.
for (const source of librarySources.filter((path) => path.endsWith(".svelte"))) {
  const types = join(distDir, `${source}.d.ts`)
  if (existsSync(types)) copyFileSync(types, join(distDir, source.replace(/\.svelte$/, ".d.svelte.ts")))
}

writeBunOnlyStub("scripts/preload.node.js", `${packageJson.name}/preload`, [])
writeBunOnlyStub("scripts/svelte-plugin.node.js", `${packageJson.name}/bun-plugin`, [
  "createSveltePlugin",
  "ensureSveltePlugin",
])
writeBunOnlyStub("scripts/runtime-plugin-support.node.js", `${packageJson.name}/runtime-plugin-support`, [
  "ensureRuntimePluginSupport",
])
writeBunOnlyStub(
  "scripts/runtime-plugin-support-configure.node.js",
  `${packageJson.name}/runtime-plugin-support/configure`,
  ["ensureRuntimePluginSupport"],
)

const exports = {
  ".": { types: "./index.d.ts", svelte: "./index.js", import: "./index.js", default: "./index.js" },
  "./renderer": { types: "./src/renderer.d.ts", import: "./src/renderer.js", default: "./src/renderer.js" },
  "./components": {
    types: "./src/components/index.d.ts",
    svelte: "./src/components/index.js",
    import: "./src/components/index.js",
    default: "./src/components/index.js",
  },
  "./preload": { bun: "./scripts/preload.js", default: "./scripts/preload.node.js" },
  "./bun-plugin": {
    types: "./scripts/svelte-plugin.d.ts",
    bun: "./scripts/svelte-plugin.js",
    default: "./scripts/svelte-plugin.node.js",
  },
  "./node-hook": { types: "./scripts/node-hook.d.ts", default: "./scripts/node-hook.js" },
  "./runtime-plugin-support": {
    types: "./scripts/runtime-plugin-support.d.ts",
    bun: "./scripts/runtime-plugin-support.js",
    default: "./scripts/runtime-plugin-support.node.js",
  },
  "./runtime-plugin-support/configure": {
    types: "./scripts/runtime-plugin-support-configure.d.ts",
    bun: "./scripts/runtime-plugin-support-configure.js",
    default: "./scripts/runtime-plugin-support-configure.node.js",
  },
}

const dependencies = { ...packageJson.dependencies }
if (dependencies["@opentui/core"] === "workspace:*") dependencies["@opentui/core"] = packageJson.version

writeFileSync(
  join(distDir, "package.json"),
  JSON.stringify(
    {
      name: packageJson.name,
      version: packageJson.version,
      description: packageJson.description,
      license: packageJson.license,
      repository: packageJson.repository,
      type: packageJson.type,
      module: "index.js",
      main: "index.js",
      types: "index.d.ts",
      svelte: "index.js",
      exports,
      dependencies,
      peerDependencies: packageJson.peerDependencies,
    },
    null,
    2,
  ) + "\n",
)

copyFileSync(join(rootDir, "README.md"), join(distDir, "README.md"))
if (existsSync(licensePath)) copyFileSync(licensePath, join(distDir, "LICENSE"))
else console.warn("Warning: LICENSE not found at the repository root")

const missing = Object.values(exports)
  .flatMap((entry) => Object.values(entry))
  .filter((path) => !existsSync(join(distDir, path)))
if (missing.length > 0) throw new Error(`Exports point at missing files: ${missing.join(", ")}`)

console.log("Library built at:", relative(process.cwd(), distDir) || distDir)
