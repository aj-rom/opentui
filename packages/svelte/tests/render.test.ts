import { afterEach, describe, expect, it } from "bun:test"
import {
  type BaseRenderable,
  BoldSpanRenderable,
  InputRenderable,
  LinkRenderable,
  Renderable,
  TextAttributes,
  TextRenderable,
} from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { flushSync } from "svelte"
import { render, testRender } from "../index.js"
import BoxInText from "./fixtures/BoxInText.svelte"
import Catalogue from "./fixtures/Catalogue.svelte"
import Counter from "./fixtures/Counter.svelte"
import DestroyInMount from "./fixtures/DestroyInMount.svelte"
import EffectThrows from "./fixtures/EffectThrows.svelte"
import Elements from "./fixtures/Elements.svelte"
import Exploding from "./fixtures/slots/Exploding.svelte"
import Form from "./fixtures/Form.svelte"
import Orphan from "./fixtures/Orphan.svelte"
import Portals from "./fixtures/Portals.svelte"
import Reorder from "./fixtures/Reorder.svelte"
import SpanInBox from "./fixtures/SpanInBox.svelte"

let setup: { renderer: { destroy(): void } } | undefined

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
})

describe("@opentui/svelte", () => {
  it("renders a style object passed to a wrapper and updates on state changes", async () => {
    const app = await testRender(Counter, { label: "Clicks" }, { width: 24, height: 7 })
    setup = app

    await app.renderOnce()
    const frame = app.captureCharFrame()
    expect(frame).toContain("Clicks: 0")
    expect(frame).toContain("shown")
    expect(frame).toContain("┌")

    app.exports.increment()
    flushSync()
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("Clicks: 1")
  })

  it("passes event props from a wrapper's spread to the renderable", async () => {
    const app = await testRender(Counter, {}, { width: 24, height: 7 })
    setup = app

    await app.renderOnce()
    await app.mockMouse.click(2, 2)
    flushSync()
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("Count: 1")
  })

  it("clears bind:ref and destroys the renderable when a block removes it", async () => {
    const app = await testRender(Counter, {}, { width: 24, height: 7 })
    setup = app

    const shown = app.exports.getShown()
    expect(shown).toBeInstanceOf(TextRenderable)

    app.exports.toggle()
    flushSync()
    await app.renderOnce()

    expect(app.exports.getShown()).toBeUndefined()
    expect(shown!.isDestroyed).toBe(true)
    expect(app.captureCharFrame()).not.toContain("shown")
  })

  it("keeps bind:value in step in both directions without moving the cursor", async () => {
    const app = await testRender(Form, {}, { width: 32, height: 6 })
    setup = app

    const input = app.exports.getInput()
    expect(input).toBeInstanceOf(InputRenderable)

    // Typing in the middle shows the bound value written back did not move the cursor to the end.
    input!.focus()
    await app.mockInput.typeText("Bb")
    await app.mockInput.pressArrow("left")
    await app.mockInput.typeText("o")
    flushSync()
    await app.renderOnce()

    expect(app.exports.getName()).toBe("Bob")
    expect(input!.cursorOffset).toBe(2)
    expect(app.captureCharFrame()).toContain("Hello Bob")

    app.exports.setName("Al")
    flushSync()
    await app.renderOnce()

    expect(input!.value).toBe("Al")
    expect(app.captureCharFrame()).toContain("Hello Al")
  })

  it("destroys the tree when the renderer is destroyed", async () => {
    const app = await testRender(Counter, {}, { width: 24, height: 7 })
    const shown = app.exports.getShown()!

    app.renderer.destroy()
    flushSync()

    expect(shown.isDestroyed).toBe(true)
  })

  it("gives lowercase elements JSX semantics and keeps every event listener", async () => {
    const app = await testRender(Elements, {}, { width: 20, height: 8 })
    setup = app
    await app.renderOnce()

    const refs = app.exports.refs()
    // A bare attribute means true, not "".
    expect(refs.bordered!.border).toBe(true)
    expect(refs.input!.focused).toBe(true)
    // A newline in markup text collapses to one space.
    expect(app.captureCharFrame()).toContain("Hi Bob")
    // A wrapper forwards function props that Svelte's spread drops.
    expect(refs.wrapped!.renderBefore).toBe(refs.drawBefore)

    await app.mockMouse.click(3, 3)
    flushSync()
    expect(refs.clicks).toEqual(["prop", "on"])
    // The listener updated state in a compiled .svelte.ts module.
    expect(app.exports.refs().count).toBe(1)
  })

  it("unmounts once mounting ends when an effect destroys the renderer during mount", async () => {
    const ticks = { count: 0, cleanedUp: false }
    await testRender(DestroyInMount, { ticks }, { width: 20, height: 4 })

    expect(ticks.cleanedUp).toBe(true)
    const count = ticks.count
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(ticks.count).toBe(count)
  })

  it("rethrows a mount error and leaves a renderer it did not create alive", async () => {
    await expect(testRender(Orphan, {}, { width: 20, height: 4 })).rejects.toThrow("must be inside <text>")

    const { renderer } = await createTestRenderer({ width: 20, height: 4 })
    setup = { renderer }
    await expect(render(Orphan, {}, renderer)).rejects.toThrow("must be inside <text>")
    expect(renderer.isDestroyed).toBe(false)

    // An effect that throws after others started: the tree comes off the renderer and the started effects stop.
    const ticks = { count: 0, cleanedUp: false }
    await expect(render(EffectThrows, { ticks }, renderer)).rejects.toThrow("effect failed")
    expect(ticks.cleanedUp).toBe(true)
    expect(renderer.root.getChildren()).toEqual([])

    // A component whose script throws fails inside mount() itself, and leaves no renderables behind.
    const registered = new Set(Renderable.renderablesByNumber.keys())
    await expect(render(Exploding, {}, renderer)).rejects.toThrow("subtree exploded")
    expect(renderer.root.getChildren()).toEqual([])
    expect(new Set(Renderable.renderablesByNumber.keys())).toEqual(registered)
  })

  it("renders the shared catalogue: text modifiers, links, kebab-case tags and a bound select", async () => {
    const app = await testRender(Catalogue, {}, { width: 42, height: 12 })
    setup = app
    await app.renderOnce()

    const lines = app.captureCharFrame().split("\n")
    expect(lines[0]).toContain("plain bold it un red link")
    expect(lines[1]).toContain("next")
    expect(app.captureCharFrame()).toContain("Tab")

    const { text, select } = app.exports.refs()
    const spans = text!.getTextChildren()
    const bold = spans.find((span: BaseRenderable) => span instanceof BoldSpanRenderable) as BoldSpanRenderable
    expect(bold.attributes & TextAttributes.BOLD).toBe(TextAttributes.BOLD)
    const link = spans.find((span: BaseRenderable) => span instanceof LinkRenderable) as LinkRenderable
    expect(link.link?.url).toBe("https://one.example")

    app.exports.setHref("https://two.example")
    flushSync()
    expect(link.link?.url).toBe("https://two.example")

    // bind:selectedIndex follows the renderable, and the renderable follows the binding.
    select!.focus()
    await app.mockInput.pressArrow("down")
    flushSync()
    expect(app.exports.refs().index).toBe(1)
    app.exports.setIndex(0)
    flushSync()
    expect(select!.getSelectedIndex()).toBe(0)
  })

  it("keeps native order through keyed reorders of elements and text nodes", async () => {
    const app = await testRender(Reorder, {}, { width: 10, height: 6 })
    setup = app

    const order = () =>
      app.exports
        .getList()!
        .getChildren()
        .map((child: BaseRenderable) => child.id)
    expect(order()).toEqual(["item-a", "item-b", "item-c"])

    for (const items of [["c", "a", "b"], ["b", "c"], ["d", "b", "a", "c"], []]) {
      app.exports.setItems(items)
      flushSync()
      expect(order()).toEqual(items.map((item) => `item-${item}`))
      await app.renderOnce()
      expect(app.captureCharFrame().split("\n")[items.length]!.startsWith(items.join(""))).toBe(true)
    }
  })

  it("throws where an element cannot be placed", async () => {
    await expect(testRender(SpanInBox, {}, { width: 10, height: 3 })).rejects.toThrow("<b> must be inside <text>")
    await expect(testRender(BoxInText, {}, { width: 10, height: 3 })).rejects.toThrow("<box> cannot be inside <text>")
  })

  it("renders a portal under the root or a bound mount, outside its siblings' native order", async () => {
    const app = await testRender(Portals, {}, { width: 30, height: 10 })
    setup = app
    await app.renderOnce()

    const { target, nested, container } = app.exports.refs()
    const ids = (parent: BaseRenderable) => parent.getChildren().map((child: BaseRenderable) => child.id)
    expect(container!.parent).toBe(app.renderer.root)
    expect(app.captureCharFrame()).toContain("portal content")
    expect(ids(nested!)).toHaveLength(1)

    // A sibling inserted before the portal finds the next sibling that is really in the parent.
    app.exports.setExtra(true)
    flushSync()
    expect(ids(nested!)).toEqual(["mid", "tail"])

    app.exports.setIntoTarget(true)
    flushSync()
    expect(container!.parent).toBe(target!)
    app.exports.setIntoTarget(false)
    flushSync()
    expect(container!.parent).toBe(app.renderer.root)

    // Removing the block that holds the portal destroys the container, which lives under the root.
    app.exports.toggle()
    flushSync()
    await app.renderOnce()
    expect(container!.isDestroyed).toBe(true)
    expect(app.renderer.root.getChildren()).not.toContain(container)
    expect(app.captureCharFrame()).not.toContain("portal content")
  })
})
