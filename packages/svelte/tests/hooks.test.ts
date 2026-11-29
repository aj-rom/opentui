import { afterEach, describe, expect, it } from "bun:test"
import type { Selection, Timeline } from "@opentui/core"
import { ManualClock } from "@opentui/core/testing"
import { flushSync } from "svelte"
import { extend, testRender } from "../index.js"
import GaugeApp from "./fixtures/GaugeApp.svelte"
import { GaugeRenderable } from "./fixtures/gauge-renderable.js"
import Hooks from "./fixtures/Hooks.svelte"
import { rate } from "./fixtures/rate.svelte.js"
import Ticker from "./fixtures/Ticker.svelte"
import TimelineHost from "./fixtures/TimelineHost.svelte"

let setup: { renderer: { destroy(): void } } | undefined

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
})

const nextInput = () => new Promise((resolve) => setTimeout(resolve, 10))

describe("@opentui/svelte hooks", () => {
  it("subscribes to renderer events while mounted and unsubscribes on unmount", async () => {
    const events: string[] = []
    const app = await testRender(Hooks, { events }, { width: 20, height: 3, kittyKeyboard: true })
    setup = app
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("size 20x3")

    // Kitty keyboard: a press of "a", then its release (event type 3).
    app.renderer.stdin.emit("data", Buffer.from("\x1b[97u\x1b[97;1:3u"))
    await nextInput()
    await app.mockInput.pasteBracketedText("pasted")
    app.renderer.stdin.emit("data", Buffer.from("\x1b[I\x1b[O"))
    await nextInput()
    app.renderer.emit("selection", {} as Selection)

    app.resize(24, 4)
    flushSync()
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("size 24x4")

    expect(events).toEqual(["press:a", "release:a", "paste:pasted", "focus", "blur", "selection", "resize:24x4"])

    app.unmount()
    events.length = 0
    await app.mockInput.typeText("b")
    app.renderer.emit("selection", {} as Selection)
    app.resize(20, 3)
    expect(events).toEqual([])
  })

  it("onAnimationTick updates on the tick's own frame and pauses with an undefined rate", async () => {
    const clock = new ManualClock()
    rate.fps = 20
    const app = await testRender(Ticker, {}, { width: 4, height: 1, clock, targetFps: 60, maxFps: 60 })
    setup = app

    let frames = 0
    app.renderer.on("frame", () => frames++)
    const run = async () => {
      frames = 0
      for (let i = 0; i < 4000; i++) {
        if (i % 4 === 0) clock.advance(1)
        await new Promise((resolve) => setImmediate(resolve))
      }
      return [frames, app.captureCharFrame().trim()]
    }

    const playing = await run()
    rate.fps = undefined
    flushSync()
    const paused = await run()
    // Same expectation as Solid's test: 20 ticks over 1000 ms, each drawn in its own frame.
    expect({ playing, paused, timers: clock.pendingTimerCount }).toEqual({
      playing: [21, "20"],
      paused: [0, "20"],
      timers: 0,
    })
  })

  it("useTimeline runs on its own renderer's clock and stops on unmount", async () => {
    const firstClock = new ManualClock()
    const secondClock = new ManualClock()
    const first = await testRender(TimelineHost, {}, { width: 10, height: 1, clock: firstClock })
    const second = await testRender(TimelineHost, {}, { width: 10, height: 1, clock: secondClock })
    const timelines: Timeline[] = [first.exports.getTimeline(), second.exports.getTimeline()]
    try {
      first.renderer.pause()
      second.renderer.pause()
      timelines[0]!.play()
      timelines[1]!.play()
      firstClock.advance(20)
      await first.renderOnce()
      expect([timelines[0]!.currentTime, timelines[1]!.currentTime]).toEqual([20, 0])

      second.unmount()
      expect(timelines[1]!.isPlaying).toBe(false)
    } finally {
      first.renderer.destroy()
      second.renderer.destroy()
    }
  })

  it("renders a custom renderable registered with extend() through a typed wrapper", async () => {
    extend({ gauge: GaugeRenderable })
    const app = await testRender(GaugeApp, {}, { width: 12, height: 1 })
    setup = app
    await app.renderOnce()

    expect(app.exports.getGauge()).toBeInstanceOf(GaugeRenderable)
    expect(app.captureCharFrame()).toContain("###")

    app.exports.setLevel(5)
    flushSync()
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("#####")
  })
})
