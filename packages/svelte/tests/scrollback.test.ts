import { afterEach, describe, expect, it } from "bun:test"
import { getLinkId, parseColor, Renderable, TextAttributes, type OptimizedBuffer } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { createScrollbackWriter, writeSvelteToScrollback } from "../index.js"
import Dimensions from "./fixtures/scrollback/Dimensions.svelte"
import Lines from "./fixtures/scrollback/Lines.svelte"
import Next from "./fixtures/scrollback/Next.svelte"
import Styled from "./fixtures/scrollback/Styled.svelte"
import Throws from "./fixtures/scrollback/Throws.svelte"

// Cases ported from Solid's scrollback writer tests.

type Setup = Awaited<ReturnType<typeof createTestRenderer>>
type Commit = { snapshot: OptimizedBuffer }

let setup: Setup | undefined
const decoder = new TextDecoder()
const splitFooter = {
  width: 40,
  height: 10,
  screenMode: "split-footer",
  footerHeight: 4,
  externalOutputMode: "capture-stdout",
  consoleMode: "disabled",
} as const

afterEach(() => {
  setup?.renderer.destroy()
  setup = undefined
})

const claimCommits = (renderer: Setup["renderer"]) => (renderer as any).externalOutputQueue.claim() as Commit[]

function claimSingleCommit(renderer: Setup["renderer"]): Commit {
  const commits = claimCommits(renderer)
  expect(commits).toHaveLength(1)
  return commits[0]!
}

const text = (commit: Commit) => decoder.decode(commit.snapshot.getRealCharBytes(true))

describe("@opentui/svelte scrollback", () => {
  it("creates styled snapshot commits from a component", async () => {
    setup = await createTestRenderer(splitFooter)
    setup.renderer.writeToScrollback(createScrollbackWriter(Styled, {}, { width: 20 }))

    const commit = claimSingleCommit(setup.renderer)
    try {
      expect(text(commit)).toContain("Alert Docs")
      const alert = commit.snapshot
        .getSpanLines()
        .flatMap((line) => line.spans)
        .find((span) => span.text.includes("Alert"))
      expect(alert?.fg.equals(parseColor("red"))).toBe(true)
      expect((alert?.attributes ?? 0) & TextAttributes.BOLD).toBe(TextAttributes.BOLD)
      expect(commit.snapshot.withBuffers((cells) => cells.attributes.some((value) => getLinkId(value) > 0))).toBe(true)
    } finally {
      commit.snapshot.destroy()
    }
  })

  it("uses snapshot dimensions for the renderer and hooks during auto-height measurement", async () => {
    setup = await createTestRenderer(splitFooter)
    setup.renderer.writeToScrollback(createScrollbackWriter(Dimensions, {}, { width: 12 }))

    const commit = claimSingleCommit(setup.renderer)
    try {
      expect(commit.snapshot.height).toBe(2)
      expect(
        text(commit)
          .trimEnd()
          .split("\n")
          .map((line) => line.trimEnd()),
      ).toEqual(["12x2", "12x2"])
    } finally {
      commit.snapshot.destroy()
    }
  })

  it("releases every renderable when the component throws", async () => {
    setup = await createTestRenderer(splitFooter)
    const registered = new Set(Renderable.renderablesByNumber.keys())
    // Unlike Solid's onCleanup, Svelte's onDestroy is attached through the component's effects, which never ran.
    expect(() => writeSvelteToScrollback(setup!.renderer, Throws, { onCleanup: () => {} })).toThrow("node failed")
    expect(new Set(Renderable.renderablesByNumber.keys())).toEqual(registered)
    expect(claimCommits(setup.renderer)).toEqual([])

    writeSvelteToScrollback(setup.renderer, Next, {}, { width: 4 })
    const commit = claimSingleCommit(setup.renderer)
    try {
      expect(text(commit).trim()).toBe("next")
    } finally {
      commit.snapshot.destroy()
    }
  })

  it.each([
    ["an explicit height", { height: 3 }, 3],
    // Each measurement adds a line, so auto-height gives up after its pass limit and keeps every line.
    ["auto-height that never settles", {}, 9],
  ] as const)("sizes the snapshot by %s", async (_name, options, height) => {
    setup = await createTestRenderer(splitFooter)
    writeSvelteToScrollback(setup.renderer, Lines, {}, { width: 10, ...options })

    const commit = claimSingleCommit(setup.renderer)
    try {
      expect(commit.snapshot.height).toBe(height)
      expect(text(commit).trimEnd().split("\n").at(-1)).toBe(`line ${height - 1}`)
    } finally {
      commit.snapshot.destroy()
    }
  })
})
