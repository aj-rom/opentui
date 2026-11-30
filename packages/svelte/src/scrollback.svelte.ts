import {
  renderScrollbackSnapshot,
  type CliRenderer,
  type ScrollbackRenderContext,
  type ScrollbackSnapshotOptions,
  type ScrollbackWriter,
} from "@opentui/core"
import { flushSync, type Component } from "svelte"
import { mountComponent } from "./mount.js"

export type SvelteScrollbackWriterOptions = ScrollbackSnapshotOptions

/** The component's props, or a function that makes them from the scrollback context. */
export type SvelteScrollbackProps<Props> = Props | ((ctx: ScrollbackRenderContext) => Props)

/** A scrollback writer that renders `component` once into a snapshot, as Solid's `createScrollbackWriter` does. */
export function createScrollbackWriter<Props extends Record<string, any>>(
  component: Component<Props>,
  props?: SvelteScrollbackProps<Props>,
  options: SvelteScrollbackWriterOptions = {},
): ScrollbackWriter {
  return (ctx) =>
    renderScrollbackSnapshot(ctx, options, {
      idPrefix: "svelte-scrollback",
      // State, so a component that reads the snapshot renderer's size in its markup follows auto-height measurement.
      createCell(initial) {
        let value = $state(initial)
        return {
          get: () => value,
          set: (next) => {
            value = next
          },
        }
      },
      // Svelte applies a change in a microtask; measurement reads the tree right after the resize.
      settle: flushSync,
      mount(renderer: CliRenderer, root) {
        const resolved = typeof props === "function" ? props(ctx) : (props ?? {})
        return mountComponent(component, resolved, root, root.ctx, renderer).unmount
      },
    })
}

export function writeSvelteToScrollback<Props extends Record<string, any>>(
  renderer: CliRenderer,
  component: Component<Props>,
  props?: SvelteScrollbackProps<Props>,
  options: SvelteScrollbackWriterOptions = {},
): void {
  renderer.writeToScrollback(createScrollbackWriter(component, props, options))
}
