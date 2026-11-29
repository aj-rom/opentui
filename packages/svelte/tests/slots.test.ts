import { afterEach, describe, expect, it } from "bun:test"
import type { PluginErrorEvent } from "@opentui/core"
import { flushSync } from "svelte"
import { testRender, type SveltePlugin } from "../index.js"
import Exploding from "./fixtures/slots/Exploding.svelte"
import { mounts } from "./fixtures/slots/mounts.svelte.js"
import Named from "./fixtures/slots/Named.svelte"
import SlotHost from "./fixtures/slots/SlotHost.svelte"
import StatusBar from "./fixtures/slots/StatusBar.svelte"

// Behaviours ported from Solid's and React's slot tests.

type Slots = { statusbar: { user: string }; sidebar: { user: string } }
type Plugin = SveltePlugin<Slots, { appName: string }>

let setup: { renderer: { destroy(): void } } | undefined

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
})

async function mountHost(placeholder: "none" | "works" | "throws" = "none") {
  const app = await testRender(SlotHost, { placeholder }, { width: 40, height: 6 })
  setup = app
  const registry = app.exports.getRegistry()
  const errors: string[] = []
  registry.onPluginError((event: PluginErrorEvent) => {
    errors.push(`${event.pluginId}:${event.slot}:${event.phase}:${event.source}:${event.error.message}`)
  })
  const frame = async () => {
    flushSync()
    // Reports made while invoking renderers wait for a microtask.
    await Promise.resolve()
    await app.renderOnce()
    return app.captureCharFrame()
  }
  return { app, registry, errors, frame }
}

const statusPlugin = (id: string, order?: number): Plugin => ({ id, order, slots: { statusbar: () => StatusBar } })

describe("@opentui/svelte slots", () => {
  it("renders the fallback with no plugin, and appends plugins after it with the registry context", async () => {
    const { registry, frame } = await mountHost()
    expect(await frame()).toContain("fallback")

    registry.register(statusPlugin("status"))
    const output = await frame()
    expect(output).toContain("fallback")
    expect(output).toContain("plugin demo sam")
  })

  it("replace hides the fallback, single_winner renders only the first plugin", async () => {
    const { app, registry, frame } = await mountHost()
    registry.register({ id: "first", order: 0, slots: { statusbar: () => Named } })
    registry.register(statusPlugin("second", 1))

    app.exports.setMode("replace")
    let output = await frame()
    expect(output).not.toContain("fallback")
    expect(output).toContain("plugin demo sam")

    app.exports.setMode("single_winner")
    output = await frame()
    expect(output).not.toContain("plugin demo sam")
    expect(output).not.toContain("fallback")
  })

  it("follows registration, slot props and the slot name", async () => {
    const { app, registry, frame } = await mountHost()
    app.exports.setMode("replace")
    const unregister = registry.register(statusPlugin("status"))
    expect(await frame()).toContain("plugin demo sam")

    app.exports.setUser("ada")
    expect(await frame()).toContain("plugin demo ada")

    app.exports.setName("sidebar")
    expect(await frame()).toContain("fallback")
    app.exports.setName("statusbar")
    expect(await frame()).toContain("plugin demo ada")

    unregister()
    expect(await frame()).toContain("fallback")
  })

  it("keeps plugin component instances when their order changes", async () => {
    const { registry, frame } = await mountHost()
    mounts.count = 0
    registry.register({ id: "a", order: 0, slots: { statusbar: () => Named } })
    registry.register({ id: "b", order: 1, slots: { statusbar: () => StatusBar } })
    await frame()
    expect(mounts.count).toBe(1)

    registry.updateOrder("a", 2)
    await frame()
    expect(mounts.count).toBe(1)
  })

  it("reports a renderer that throws, and falls back or shows the placeholder", async () => {
    const broken: Plugin = {
      id: "broken",
      slots: {
        statusbar() {
          throw new Error("render failed")
        },
      },
    }

    const plain = await mountHost()
    plain.app.exports.setMode("replace")
    plain.registry.register(broken)
    expect(await plain.frame()).toContain("fallback")
    expect(plain.errors).toEqual(["broken:statusbar:render:svelte:render failed"])
    plain.app.renderer.destroy()

    const withPlaceholder = await mountHost("works")
    withPlaceholder.app.exports.setMode("replace")
    withPlaceholder.registry.register(broken)
    const output = await withPlaceholder.frame()
    expect(output).toContain("failed broken")
    expect(output).not.toContain("fallback")
  })

  it("catches a plugin component that throws while rendering", async () => {
    const { app, registry, errors, frame } = await mountHost()
    app.exports.setMode("replace")
    registry.register({ id: "exploding", slots: { statusbar: () => Exploding } })

    expect(await frame()).toContain("fallback")
    expect(errors).toContain("exploding:statusbar:render:svelte:subtree exploded")
  })

  it("keeps healthy plugin output when another plugin fails", async () => {
    const { app, registry, frame } = await mountHost()
    app.exports.setMode("replace")
    registry.register({ id: "exploding", order: 0, slots: { statusbar: () => Exploding } })
    registry.register(statusPlugin("healthy", 1))

    const output = await frame()
    expect(output).toContain("plugin demo sam")
    expect(output).not.toContain("fallback")
  })

  it("reports a placeholder that throws and keeps the fallback", async () => {
    const { app, registry, errors, frame } = await mountHost("throws")
    app.exports.setMode("single_winner")
    registry.register({ id: "exploding", slots: { statusbar: () => Exploding } })

    expect(await frame()).toContain("fallback")
    expect(errors).toEqual([
      "exploding:statusbar:render:svelte:subtree exploded",
      "exploding:statusbar:error_placeholder:svelte:placeholder exploded",
    ])
  })

  it("renders nothing for a plugin whose renderer returns null, falling back in single_winner", async () => {
    const { app, registry, frame } = await mountHost()
    registry.register({ id: "empty", slots: { statusbar: () => null } })
    app.exports.setMode("single_winner")
    expect(await frame()).toContain("fallback")
  })
})
