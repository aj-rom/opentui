import { afterEach, describe, expect, it } from "bun:test"
import { InputRenderable, TextRenderable } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { flushSync } from "svelte"
import { render, testRender } from "../index.js"
import Counter from "./fixtures/Counter.svelte"
import DestroyInMount from "./fixtures/DestroyInMount.svelte"
import Elements from "./fixtures/Elements.svelte"
import Form from "./fixtures/Form.svelte"
import Orphan from "./fixtures/Orphan.svelte"

let setup: { renderer: { destroy(): void } } | undefined

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
})

const settle = () => new Promise<void>((resolve) => process.nextTick(resolve))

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
    await settle()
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
    await settle()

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
  })
})
