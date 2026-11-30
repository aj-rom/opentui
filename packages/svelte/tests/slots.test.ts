import { afterEach, describe, expect, it } from "bun:test"
import { SlotTree, type PluginErrorEvent } from "@opentui/core"
import { flushSync } from "svelte"
import { testRender, type SveltePlugin, type SvelteSlotNode } from "../index.js"
import BareText from "./fixtures/slots/BareText.svelte"
import Chip from "./fixtures/slots/Chip.svelte"
import { log } from "./fixtures/slots/log.js"
import LooseSpan from "./fixtures/slots/LooseSpan.svelte"
import OtherSlot from "./fixtures/slots/OtherSlot.svelte"
import Plain from "./fixtures/slots/Plain.svelte"
import StatusSlot from "./fixtures/slots/StatusSlot.svelte"
import TreeHost from "./fixtures/slots/TreeHost.svelte"
import UserText from "./fixtures/slots/UserText.svelte"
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

  it("fails a plugin that renders text outside <text> into its placeholder", async () => {
    const { registry, errors, frame } = await mountHost("works")
    registry.register({ id: "bare", slots: { statusbar: () => BareText } })
    registry.register(statusPlugin("status"))

    const output = await frame()
    expect(output).toContain("failed bare")
    expect(output).toContain("plugin demo sam")
    expect(errors).toEqual([
      'bare:statusbar:render:svelte:[@opentui/svelte] A slot plugin rendered text "hi" outside <text>; wrap it in <text>',
    ])
  })

  it("renders nothing for a plugin whose renderer returns null, falling back in single_winner", async () => {
    const { app, registry, frame } = await mountHost()
    registry.register({ id: "empty", slots: { statusbar: () => null } })
    app.exports.setMode("single_winner")
    expect(await frame()).toContain("fallback")
  })
})

describe("@opentui/svelte tree slots", () => {
  type TreeSlots = { footer: { user: string }; "footer.status": {}; other: {} }

  async function mountTree(
    tree: SlotTree<SvelteSlotNode, TreeSlots>,
    scenario: "nested" | "single" | "plain" | "escape",
    withPlaceholder = false,
  ) {
    const app = await testRender(TreeHost, { tree, scenario, withPlaceholder }, { width: 60, height: 4 })
    setup = app
    const frame = async () => {
      flushSync()
      await app.renderOnce()
      return app.captureCharFrame().split("\n")[0]!.trim()
    }
    return { app, frame }
  }

  it("renders placements around the children, mounts each claim once, and checks containment", async () => {
    const tree = new SlotTree<SvelteSlotNode, TreeSlots>()
    log.length = 0
    const a = tree.owner("a")
    a.claim({ after: "footer.status", render: () => ({ component: Chip, props: { label: "[after]" } }) })
    a.claim({ append: "footer", render: () => UserText })
    tree
      .owner("b")
      .claim({ before: "footer.status", render: () => ({ component: Chip, props: { label: "[before]" } }) })

    const { app, frame } = await mountTree(tree, "nested")
    expect(await frame()).toBe("[before]status[after][ava]")

    app.exports.setUser("kai")
    const b = tree.owner("b")
    b.reset()
    b.claim({ replace: "footer.status", render: () => ({ component: Plain, props: { label: "(mine)" } }) })
    expect(await frame()).toBe("(mine)[after][kai]")
    expect(log).toEqual(["+[before]", "+[after]", "-[before]"])

    app.renderer.destroy()
    await expect(mountTree(tree, "escape")).rejects.toThrow('Slot "other" is mounted inside "footer"')
  })

  it("mounts a claim once when another claim mounts its target slot, and releases it all on dispose", async () => {
    const tree = new SlotTree<SvelteSlotNode, TreeSlots>()
    log.length = 0
    tree.owner("host").claim({ append: "footer", render: () => StatusSlot })
    tree.owner("ext").claim({ append: "footer.status", render: () => ({ component: Chip, props: { label: "ext" } }) })

    const { app, frame } = await mountTree(tree, "single")
    expect([await frame(), log]).toEqual(["ext", ["+ext"]])

    // Without the nested slot, the claim falls back to its mounted ancestor, footer.
    tree.owner("host").reset()
    await Promise.resolve()
    expect([await frame(), log]).toEqual(["ext", ["+ext", "-ext", "+ext"]])

    app.exports.hide()
    flushSync()
    expect([log, tree.resolution().placed.size]).toEqual([["+ext", "-ext", "+ext", "-ext"], 0])
  })

  it("checks a slot that a replace claim mounts against the replaced slot", async () => {
    const errors: string[] = []
    const tree = new SlotTree<SvelteSlotNode, TreeSlots>({ onError: (event) => errors.push(event.error.message) })
    tree.owner("x").claim({ replace: "footer", render: () => OtherSlot })

    const { frame } = await mountTree(tree, "plain")
    expect([await frame(), errors]).toEqual([
      "",
      ['Slot "other" is mounted inside "footer" but its path does not extend it'],
    ])
  })

  it("contains a claim that renders text outside <text> in its own boundary, reported once", async () => {
    const errors: string[] = []
    const tree = new SlotTree<SvelteSlotNode, TreeSlots>({
      onError: (event) => errors.push(`${event.owner} ${event.path}: ${event.error.message}`),
    })
    tree.owner("bare").claim({ append: "footer", render: () => BareText })
    tree.owner("span").claim({ append: "footer", render: () => LooseSpan })
    tree.owner("ok").claim({ append: "footer", render: () => UserText })

    const { app, frame } = await mountTree(tree, "plain", true)
    expect(await frame()).toBe("(bare)(span)[ava]")
    app.exports.setUser("kai")
    expect(await frame()).toBe("(bare)(span)[kai]")
    expect(errors).toEqual([
      'bare footer: [@opentui/svelte] A slot plugin rendered text "hi" outside <text>; wrap it in <text>',
      "span footer: [@opentui/svelte] A slot plugin rendered <span> outside <text>; wrap it in <text>",
    ])
  })
})
