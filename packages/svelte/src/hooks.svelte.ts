import {
  getTimelineEngine,
  Timeline,
  type AnimationTickCallback,
  type AnimationTickOptions,
  type KeyEvent,
  type PasteEvent,
  type Selection,
  type TimelineOptions,
} from "@opentui/core"
import { flushSync } from "svelte"
import { createSubscriber } from "svelte/reactivity"
import { useRenderer } from "./context.js"

// Call these while a component initialises, like Svelte's lifecycle functions. Each one subscribes once the component
// mounts and unsubscribes when it is destroyed.

type Emitter = {
  on(event: string, listener: (...args: any[]) => void): unknown
  off(event: string, listener: (...args: any[]) => void): unknown
}

function listen(target: Emitter, event: string, listener: (...args: any[]) => void): void {
  $effect(() => {
    target.on(event, listener)
    return () => target.off(event, listener)
  })
}

export interface UseKeyboardOptions {
  /** Also receive release events, with `eventType: "release"`. Needs a terminal that reports them. */
  release?: boolean
}

/** Calls `callback` for each key press, key repeats included. */
export function useKeyboard(callback: (key: KeyEvent) => void, options?: UseKeyboardOptions): void {
  const keys = useRenderer().keyInput
  listen(keys, "keypress", callback)
  if (options?.release) listen(keys, "keyrelease", callback)
}

/** Calls `callback` for each bracketed paste. */
export function usePaste(callback: (event: PasteEvent) => void): void {
  listen(useRenderer().keyInput, "paste", callback)
}

export function onResize(callback: (width: number, height: number) => void): void {
  listen(useRenderer(), "resize", callback)
}

/** Calls `callback` when the terminal window gains focus. */
export function onFocus(callback: () => void): void {
  listen(useRenderer(), "focus", callback)
}

/** Calls `callback` when the terminal window loses focus. */
export function onBlur(callback: () => void): void {
  listen(useRenderer(), "blur", callback)
}

export function useSelectionHandler(callback: (selection: Selection) => void): void {
  listen(useRenderer(), "selection", callback)
}

/** The terminal size. Reading `width` or `height` in a template or effect updates it on resize. */
export function useTerminalDimensions(): { readonly width: number; readonly height: number } {
  const renderer = useRenderer()
  const subscribe = createSubscriber((update) => {
    renderer.on("resize", update)
    return () => renderer.off("resize", update)
  })
  return {
    get width() {
      subscribe()
      return renderer.width
    },
    get height() {
      subscribe()
      return renderer.height
    },
  }
}

/**
 * Calls `callback` at `fps` on the renderer's shared animation clock. Pass a function to change the rate reactively;
 * a rate of `undefined` pauses. State changed in the callback is applied before the tick's frame draws.
 */
export function onAnimationTick(
  fps: number | undefined | (() => number | undefined),
  callback: AnimationTickCallback,
  options?: AnimationTickOptions,
): void {
  const renderer = useRenderer()
  $effect(() => {
    const rate = typeof fps === "function" ? fps() : fps
    if (rate === undefined) return
    return renderer.onAnimationTick(
      rate,
      (deltaTime, ticks, time) => {
        callback(deltaTime, ticks, time)
        // Svelte would otherwise apply the change in a microtask, after this frame.
        flushSync()
      },
      options,
    )
  })
}

/** A timeline on the component's renderer. It plays on mount unless `autoplay` is false, and stops on destroy. */
export function useTimeline(options: TimelineOptions = {}): Timeline {
  const engine = getTimelineEngine(useRenderer())
  const timeline = new Timeline(options)
  $effect(() => {
    if (options.autoplay !== false) timeline.play()
    engine.register(timeline)
    return () => {
      try {
        timeline.pause()
      } finally {
        engine.unregister(timeline)
      }
    }
  })
  return timeline
}
