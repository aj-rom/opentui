import {
  renderScrollbackSnapshot,
  type CliRenderer,
  type ScrollbackRenderContext,
  type ScrollbackSnapshotOptions,
  type ScrollbackWriter,
} from "@opentui/core"
import { createSignal, type JSX } from "solid-js"
import { RendererContext } from "./elements/index.js"
import { _render as renderInternal, createComponent } from "./reconciler.js"

export type SolidScrollbackWriterOptions = ScrollbackSnapshotOptions

export type SolidScrollbackNode = (ctx: ScrollbackRenderContext) => JSX.Element

export function createScrollbackWriter(
  node: SolidScrollbackNode,
  options: SolidScrollbackWriterOptions = {},
): ScrollbackWriter {
  return (ctx) =>
    renderScrollbackSnapshot(ctx, options, {
      idPrefix: "solid-scrollback",
      // Signals, so a component that reads the snapshot renderer's size tracks it.
      createCell(initial) {
        const [get, set] = createSignal(initial)
        return { get, set }
      },
      mount: (renderer: CliRenderer, root) =>
        renderInternal(
          () =>
            createComponent(RendererContext.Provider, {
              get value() {
                return renderer
              },
              get children() {
                return node(ctx)
              },
            }),
          root,
        ),
    })
}

export function writeSolidToScrollback(
  renderer: CliRenderer,
  node: SolidScrollbackNode,
  options: SolidScrollbackWriterOptions = {},
): void {
  renderer.writeToScrollback(createScrollbackWriter(node, options))
}
