import type { BaseRenderable } from "@opentui/core"
import type { Snippet } from "svelte"

/** Props of a wrapper component: the renderable's options, a `style` object of the same options, and a bindable ref. */
export type WrapperProps<TOptions, TRenderable extends BaseRenderable> = Partial<TOptions> & {
  style?: Partial<TOptions>
  /** Bind with `bind:ref` to receive the renderable once it is mounted. */
  ref?: TRenderable
  children?: Snippet
}

/** Props of a wrapper for a focusable renderable, which focuses it while `focused` is true. */
export type FocusableWrapperProps<TOptions, TRenderable extends BaseRenderable> = WrapperProps<
  TOptions,
  TRenderable
> & {
  focused?: boolean
}
