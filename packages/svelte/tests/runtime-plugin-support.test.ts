import { describe, expect, it } from "bun:test"
import { join } from "node:path"

describe("@opentui/svelte runtime plugin support", () => {
  it("gives a plugin in node_modules the host's modules and compiles its components against them", () => {
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "runtime-plugin-support.fixture.ts")], {
      cwd: join(import.meta.dir, ".."),
      stdout: "pipe",
      stderr: "pipe",
      env: process.env,
    })

    const stdout = result.stdout.toString()
    expect(result.stderr.toString()).not.toContain("error")
    expect(result.exitCode).toBe(0)
    for (const line of ["core=true", "adapter=true", "svelte=true", "rendered=true"]) expect(stdout).toContain(line)
  })
})
