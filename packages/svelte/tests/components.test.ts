import { afterEach, beforeEach, describe, expect, it } from "bun:test"
import { resolve } from "node:path"
import {
  ASCIIFontRenderable,
  CodeRenderable,
  DiffRenderable,
  ImageRenderable,
  LineNumberRenderable,
  MarkdownRenderable,
  ResourceContext,
  RGBA,
  ScrollBoxRenderable,
  SyntaxStyle,
  TabSelectRenderable,
  TextareaRenderable,
  TimeToFirstDrawRenderable,
  VideoRenderable,
} from "@opentui/core"
import { MockTreeSitterClient } from "@opentui/core/testing"
import { flushSync } from "svelte"
import { testRender } from "../index.js"
import Wrappers from "./fixtures/Wrappers.svelte"

type Kind = Parameters<typeof Wrappers>[1]["kind"]

// Render checks for the wrappers that render.test.ts does not mount, with setups taken from Solid's tests.

const PNG_1X1 = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWP4z8DwHwAFAAH/e+m+7wAAAABJRU5ErkJggg==",
    "base64",
  ),
)
// Resolved from the package directory, where both the Bun and the bundled Node runs start.
const VIDEO_FIXTURE = resolve("../core/src/tests/fixtures/video/testsrc-160x90-24fps-2s-video-only.mp4")

let setup: { renderer: { destroy(): void } } | undefined
let resources: ResourceContext
let syntaxStyle: SyntaxStyle
let treeSitterClient: MockTreeSitterClient

beforeEach(() => {
  resources = new ResourceContext({ objectCapacity: 65536, renderCellsMax: 1000000 })
  syntaxStyle = SyntaxStyle.fromStyles({ default: { fg: RGBA.fromValues(1, 1, 1, 1) } }, resources)
  treeSitterClient = new MockTreeSitterClient()
  treeSitterClient.setMockResult({ highlights: [] })
})

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
  resources.destroy()
})

const mountWrapper = async (
  kind: Kind,
  props: Record<string, unknown>,
  size: { width: number; height: number } = { width: 40, height: 12 },
) => {
  const app = await testRender(Wrappers, { kind, props }, size)
  setup = app
  await app.renderOnce()
  return app
}

describe("@opentui/svelte components", () => {
  it("Textarea shows its initial value and forwards edits through an event prop", async () => {
    let changes = 0
    const app = await mountWrapper("textarea", {
      initialValue: "Hello\nWorld",
      width: 20,
      height: 4,
      onContentChange: () => changes++,
    })

    const textarea = app.exports.refs().ref as TextareaRenderable
    expect(textarea).toBeInstanceOf(TextareaRenderable)
    const frame = app.captureCharFrame()
    expect(frame).toContain("Hello")
    expect(frame).toContain("World")

    textarea.focus()
    await app.mockInput.typeText("!")
    expect(textarea.plainText).toContain("!")
    expect(changes).toBeGreaterThan(0)
  })

  it("Code renders inside LineNumber with a gutter", async () => {
    const app = await mountWrapper("code", {
      content: "function test() {\n  return 42\n}",
      filetype: "javascript",
      syntaxStyle,
      treeSitterClient,
    })
    treeSitterClient.resolveAllHighlightOnce()
    await new Promise((resolve) => setTimeout(resolve, 10))
    await app.renderOnce()

    const { ref, inner } = app.exports.refs()
    expect(ref).toBeInstanceOf(LineNumberRenderable)
    expect(inner).toBeInstanceOf(CodeRenderable)
    const frame = app.captureCharFrame()
    expect(frame).toContain("function test()")
    expect(frame).toContain(" 1 ")
    expect(frame).toContain(" 3 ")
  })

  it("Diff renders a unified diff", async () => {
    const app = await mountWrapper(
      "diff",
      {
        diff: "--- a/x.js\n+++ b/x.js\n@@ -1,2 +1,2 @@\n function add(a, b) {\n-  return a + b\n+  return b + a\n }",
        view: "unified",
        filetype: "javascript",
        syntaxStyle,
        treeSitterClient,
      },
      { width: 52, height: 14 },
    )
    await new Promise((resolve) => setTimeout(resolve, 10))
    await app.renderOnce()

    expect(app.exports.refs().ref).toBeInstanceOf(DiffRenderable)
    const frame = app.captureCharFrame()
    expect(frame).toContain("function add")
    expect(frame).toContain("return b + a")
  })

  it("Markdown renders its content and updates it", async () => {
    const app = await mountWrapper("markdown", { content: "# Title\n\nFirst", syntaxStyle, treeSitterClient })
    await app.renderOnce()

    expect(app.exports.refs().ref).toBeInstanceOf(MarkdownRenderable)
    expect(app.captureCharFrame()).toContain("First")

    app.exports.setProps({ content: "# Title\n\nSecond", syntaxStyle, treeSitterClient })
    flushSync()
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("Second")
  })

  it("AsciiFont draws large glyphs", async () => {
    const app = await mountWrapper("ascii-font", { text: "Hi" })

    expect(app.exports.refs().ref).toBeInstanceOf(ASCIIFontRenderable)
    const drawn = app
      .captureCharFrame()
      .split("\n")
      .filter((line) => line.trim() !== "")
    expect(drawn.length).toBeGreaterThan(1)
  })

  it("ScrollBox clips its children and scrolls", async () => {
    const app = await mountWrapper("scrollbox", {})

    const scrollbox = app.exports.refs().ref as ScrollBoxRenderable
    expect(scrollbox).toBeInstanceOf(ScrollBoxRenderable)
    expect(app.captureCharFrame()).toContain("item 0")
    expect(app.captureCharFrame()).not.toContain("item 19")

    scrollbox.scrollTo(16)
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("item 19")
  })

  it("TabSelect keeps bind:selectedIndex in step in both directions", async () => {
    const options = ["One", "Two", "Three"].map((name) => ({ name, description: "" }))
    const app = await mountWrapper("tab-select", { options })

    const tabs = app.exports.refs().ref as TabSelectRenderable
    expect(tabs).toBeInstanceOf(TabSelectRenderable)
    tabs.focus()
    await app.mockInput.pressArrow("right")
    flushSync()
    expect(app.exports.refs().index).toBe(1)

    app.exports.setIndex(2)
    flushSync()
    expect(tabs.getSelectedIndex()).toBe(2)
  })

  it("Image loads a source, replaces it and clears it", async () => {
    const app = await mountWrapper(
      "image",
      { source: PNG_1X1, protocol: "blocks", width: 2, height: 1 },
      {
        width: 4,
        height: 2,
      },
    )
    const image = app.exports.refs().ref as ImageRenderable
    expect(image).toBeInstanceOf(ImageRenderable)
    await image.loadPromise
    await app.renderOnce()
    const first = image.image!
    expect(first.width).toBe(1)
    expect(app.captureCharFrame()).toContain("█")

    app.exports.setProps({ source: undefined, protocol: "blocks", width: 2, height: 1 })
    flushSync()
    await app.renderOnce()
    expect(image.image).toBeNull()
    expect(() => first.info()).toThrow("NativeImage is disposed")
  })

  it("Image cancels a pending load when it is removed", async () => {
    let controller!: ReadableStreamDefaultController<Uint8Array>
    let cancelled = false
    let loads = 0
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(streamController) {
          controller = streamController
        },
        cancel() {
          cancelled = true
        },
      }),
    )
    const app = await mountWrapper("image", { source: response, onLoad: () => loads++ }, { width: 4, height: 2 })
    const image = app.exports.refs().ref as ImageRenderable
    const pending = image.loadPromise!

    app.exports.hide()
    flushSync()
    if (!cancelled) {
      controller.enqueue(PNG_1X1)
      controller.close()
    }
    await pending

    expect(cancelled).toBe(true)
    expect(loads).toBe(0)
    expect(image.image).toBeNull()
  })

  it("Video opens a source and reports it ready", async () => {
    const readies: number[] = []
    const failures: string[] = []
    const app = await mountWrapper(
      "video",
      {
        source: VIDEO_FIXTURE,
        audio: false,
        maxFps: 12,
        width: 8,
        height: 4,
        onReady: (metadata: { width: number }) => readies.push(metadata.width),
        onError: (error: Error) => failures.push(error.message),
      },
      { width: 12, height: 6 },
    )

    const video = app.exports.refs().ref as VideoRenderable
    expect(video).toBeInstanceOf(VideoRenderable)
    expect(failures).toEqual([])
    expect(readies).toEqual([160])
    expect(video.maxFps).toBe(12)
  })

  it("TimeToFirstDraw reports the time to the first frame", async () => {
    const app = await mountWrapper("time-to-first-draw", { width: 30, height: 1 })
    await app.renderOnce()

    expect(app.exports.refs().ref).toBeInstanceOf(TimeToFirstDrawRenderable)
    expect(app.captureCharFrame()).toMatch(/\d/)
  })
})
