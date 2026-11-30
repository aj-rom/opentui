import type { Renderable } from "./Renderable.js"
import { BoxRenderable } from "./renderables/Box.js"
import type { CliRenderer, ScrollbackRenderContext, ScrollbackSnapshot } from "./renderer.js"

// The framework-independent half of a framework's scrollback writer: the snapshot's renderer and root, its dimensions,
// auto-height measurement and teardown. The Solid and Svelte adapters mount their trees into it.

export interface ScrollbackSnapshotOptions {
  width?: number
  height?: number
  rowColumns?: number
  startOnNewLine?: boolean
  trailingNewline?: boolean
}

/** One snapshot dimension. A framework passes a reactive cell, so components that read the renderer's size update. */
export interface ScrollbackSnapshotCell {
  get(): number
  set(value: number): void
}

export interface ScrollbackSnapshotMount {
  /** Mounts the framework tree into `root`, with `renderer` as the renderer its components see. Returns its teardown. */
  mount(renderer: CliRenderer, root: Renderable): () => void
  /** Creates a dimension cell. Defaults to a plain value. */
  createCell?(initial: number): ScrollbackSnapshotCell
  /** Runs after a height change is announced, before it is measured: a framework applies pending updates here. */
  settle?(): void
  /** Prefix for the root renderable's id. */
  idPrefix?: string
}

const MAX_AUTO_HEIGHT_PASSES = 4
let rootCounter = 0

function plainCell(initial: number): ScrollbackSnapshotCell {
  let value = initial
  return {
    get: () => value,
    set: (next) => {
      value = next
    },
  }
}

function normalizeDimension(value: number | undefined, axis: "width" | "height"): number | undefined {
  if (value === undefined) return undefined
  if (!Number.isFinite(value)) throw new Error(`createScrollbackWriter requires a finite ${axis}`)
  return Math.max(1, Math.trunc(value))
}

function clearLifecyclePasses(renderContext: ScrollbackRenderContext["renderContext"]): void {
  for (const renderable of [...renderContext.getLifecyclePasses()]) {
    renderContext.unregisterLifecyclePass(renderable)
  }
}

/** Renders one scrollback snapshot of a framework tree. */
export function renderScrollbackSnapshot(
  ctx: ScrollbackRenderContext,
  options: ScrollbackSnapshotOptions,
  framework: ScrollbackSnapshotMount,
): ScrollbackSnapshot {
  const createCell = framework.createCell ?? plainCell
  const width = normalizeDimension(options.width, "width") ?? Math.max(1, Math.trunc(ctx.width))
  const height = normalizeDimension(options.height, "height")
  const startOnNewLine = options.startOnNewLine ?? true
  const firstLineWidth =
    !startOnNewLine && ctx.tailColumn > 0 && ctx.tailColumn < ctx.width
      ? Math.min(width, ctx.width - ctx.tailColumn)
      : width

  // A renderer for the snapshot: the live render context, with the snapshot's size and first-line offset.
  const renderContext = ctx.renderContext
  const widthCell = createCell(width)
  const heightCell = createCell(height ?? Math.max(1, renderContext.height))
  const renderer = Object.create(renderContext) as CliRenderer
  let offset = width - firstLineWidth
  Object.defineProperties(renderer, {
    width: { get: () => widthCell.get(), enumerable: true, configurable: true },
    height: { get: () => heightCell.get(), enumerable: true, configurable: true },
    claimFirstLineOffset: {
      value: () => {
        const out = offset
        offset = 0
        return out
      },
      enumerable: true,
      configurable: true,
    },
  })

  const root = new BoxRenderable(renderer, {
    id: `${framework.idPrefix ?? "scrollback"}-root-${rootCounter++}`,
    position: "absolute",
    left: 0,
    top: 0,
    width,
    height: height ?? "auto",
    border: false,
    backgroundColor: "transparent",
    shouldFill: false,
    flexDirection: "column",
  })
  Object.defineProperty(renderer, "root", { value: root, enumerable: true, configurable: true })

  let dispose: (() => void) | undefined
  let disposed = false
  const teardown = () => {
    if (disposed) return
    disposed = true
    dispose?.()
  }

  const resolveHeight = (): number => {
    for (let pass = 0; pass < MAX_AUTO_HEIGHT_PASSES; pass++) {
      const measured = renderContext.nativeScene!.measureSnapshot(root)
      if (measured === heightCell.get()) {
        clearLifecyclePasses(renderContext)
        return measured
      }
      heightCell.set(measured)
      renderer.emit("resize", widthCell.get(), measured)
      framework.settle?.()
    }
    // Give up on converging the synthetic height and let the final render rerun lifecycle passes against the last
    // consistent tree state.
    return renderContext.nativeScene!.measureSnapshot(root)
  }

  try {
    dispose = framework.mount(renderer, root)
    return {
      root,
      width,
      height: height ?? resolveHeight(),
      rowColumns: options.rowColumns,
      startOnNewLine,
      trailingNewline: options.trailingNewline,
      teardown,
    }
  } catch (error) {
    teardown()
    root.destroyRecursively()
    throw error
  }
}
