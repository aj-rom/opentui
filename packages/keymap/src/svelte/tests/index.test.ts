import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { createTestRenderer, type TestRendererOptions } from "@opentui/core/testing"
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui"
import { render } from "@opentui/svelte"
import { flushSync, type Component } from "svelte"
import { createDiagnosticHarness } from "../../tests/diagnostic-harness.js"
import GlobalView from "./fixtures/GlobalView.svelte"
import Host from "./fixtures/Host.svelte"
import LocalWithoutTarget from "./fixtures/LocalWithoutTarget.svelte"
import MatcherView from "./fixtures/MatcherView.svelte"
import Probe from "./fixtures/Probe.svelte"
import { probed } from "./fixtures/probed.js"
import { refs } from "./fixtures/refs.js"
import SelectorView from "./fixtures/SelectorView.svelte"
import { counters } from "./fixtures/counters.js"
import { resetState, shared } from "./fixtures/state.svelte.js"
import TargetView from "./fixtures/TargetView.svelte"

// Cases ported from the Solid binding's tests.

const diagnostics = createDiagnosticHarness()
let setup: Awaited<ReturnType<typeof createTestRenderer>> | undefined

describe("svelte keymap hooks", () => {
  beforeEach(() => {
    resetState()
    probed.length = 0
  })

  afterEach(() => {
    setup?.renderer.destroy()
    setup = undefined
    diagnostics.assertNoUnhandledDiagnostics()
  })

  async function mount(view: Component, options: TestRendererOptions = { width: 24, height: 8 }) {
    const testSetup = await createTestRenderer(options)
    setup = testSetup
    const keymap = diagnostics.trackKeymap(createDefaultOpenTuiKeymap(testSetup.renderer))
    await render(Host, { keymap, view }, testSetup.renderer)
    return Object.assign(testSetup, { keymap })
  }

  test("useKeymap returns the provided keymap", async () => {
    await mount(Probe)
    expect(probed[0]).toBeDefined()
    expect(probed[1]).toBe(probed[0])
  })

  test("useBindings registers global bindings and cleans them up on unmount", async () => {
    const app = await mount(GlobalView)
    app.keymap.registerLayer({ commands: [{ name: "global", run: () => shared.calls.push("global") }] })

    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["global"])

    shared.visible = false
    flushSync()
    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["global"])
  })

  test("useBindings can bind local bindings through a target accessor", async () => {
    const app = await mount(TargetView)

    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["target"])

    shared.active = "second"
    flushSync()
    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["target"])
  })

  test("useKeymapSelector updates on focus changes and direct blur", async () => {
    const app = await mount(SelectorView)
    const frame = async () => {
      await Bun.sleep(0)
      flushSync()
      await app.renderOnce()
      return app.captureCharFrame()
    }

    expect(await frame()).toContain("Active: x")
    refs.second!.focus()
    expect(await frame()).toContain("Active: y")
    refs.second!.blur()
    expect(await frame()).toContain("Active: <none>")
  })

  test("reactiveMatcher follows its state and is disposed with the layer", async () => {
    const app = await mount(MatcherView)
    const frame = async () => {
      flushSync()
      await app.renderOnce()
      return app.captureCharFrame()
    }

    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual([])
    expect(await frame()).toContain("Active: <none>")

    let stateChanges = 0
    app.keymap.on("state", () => stateChanges++)
    shared.enabled = true
    flushSync()
    // The matcher tells the keymap, which announces a state change.
    await Bun.sleep(0)
    expect(stateChanges).toBeGreaterThan(0)
    expect(await frame()).toContain("Active: x")
    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["guarded"])

    shared.enabled = false
    flushSync()
    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["guarded"])

    shared.visible = false
    flushSync()
    const reads = counters.reads
    shared.enabled = true
    flushSync()
    app.mockInput.pressKey("x")
    expect(shared.calls).toEqual(["guarded"])
    // Unregistering the layer stopped the matcher's effect.
    expect(counters.reads).toBe(reads)
  })

  test("useBindings rejects local bindings without a target accessor", async () => {
    await expect(mount(LocalWithoutTarget)).rejects.toThrow("useBindings local bindings need a target accessor")
  })
})
