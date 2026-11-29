import { afterEach, describe, expect, it } from "bun:test"
import { InputRenderable, TextRenderable } from "@opentui/core"
import { flushSync } from "svelte"
import { testRender } from "../index.js"
import Counter from "./fixtures/Counter.svelte"
import Form from "./fixtures/Form.svelte"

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

    input!.focus()
    await app.mockInput.typeText("Bob")
    flushSync()
    await app.renderOnce()

    expect(app.exports.getName()).toBe("Bob")
    expect(input!.cursorOffset).toBe(3)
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
})
