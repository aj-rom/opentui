import type { KeyEvent, Renderable } from "@opentui/core"
import { getContext, onDestroy, setContext, untrack } from "svelte"
import { createSubscriber } from "svelte/reactivity"
import { type Keymap, type Layer, type ReactiveMatcher, type TargetMode } from "../index.js"
import { createLayerSlot } from "../services/extension-context.js"

// The Svelte binding, a rune module that the app's Svelte plugin compiles. It mirrors the Solid binding; Svelte context
// takes the place of <KeymapProvider>, since a Svelte component cannot provide context from a prop.

type OpenTuiKeymap = Keymap<Renderable, KeyEvent>

const keymapKey = Symbol.for("opentui.keymap.svelte")

/** Makes `keymap` available to useKeymap() and the other hooks in this component and below. */
export function provideKeymap(keymap: OpenTuiKeymap): void {
  setContext(keymapKey, keymap)
}

export function useKeymap(): OpenTuiKeymap {
  const keymap = getContext<OpenTuiKeymap | undefined>(keymapKey)
  if (!keymap) throw new Error("Keymap not found. Call provideKeymap() in a parent component.")
  return keymap
}

/**
 * Derives a view of the keymap. `current` re-runs `selector` after each batched keymap state change, when it is read in
 * markup or an effect.
 */
export function useKeymapSelector<T>(selector: (keymap: OpenTuiKeymap) => T): { readonly current: T } {
  const keymap = useKeymap()
  const subscribe = createSubscriber((update) => keymap.on("state", update))
  let previous: { value: T } | undefined
  const value = $derived.by(() => {
    subscribe()
    try {
      previous = { value: selector(keymap) }
    } catch (error) {
      // A selector can outlive its keymap's host for a frame while the tree unmounts.
      const destroyed = error instanceof Error && error.message === "Cannot use a keymap after its host was destroyed"
      if (!previous || !destroyed) throw error
    }
    return previous.value
  })
  return {
    get current() {
      return value
    },
  }
}

export type UseBindingsTarget<TRenderable extends Renderable = Renderable> = () => TRenderable | null | undefined

export interface UseBindingsLayer<TRenderable extends Renderable = Renderable> extends Omit<
  Layer<Renderable, KeyEvent>,
  "target" | "targetMode"
> {
  target?: UseBindingsTarget<TRenderable>
  targetMode?: TargetMode
}

/**
 * Registers the layer `createLayer` returns while the component is mounted, and replaces it when state it reads
 * changes. A layer with `target` binds to that renderable, `focus-within` by default; read a `bind:ref` there.
 */
export function useBindings<TRenderable extends Renderable = Renderable>(
  createLayer: () => UseBindingsLayer<TRenderable>,
): void {
  const replaceLayer = createLayerSlot(useKeymap())
  onDestroy(() => replaceLayer(undefined))

  $effect(() => {
    const layer = createLayer()
    const hasExplicitTarget = layer.target !== undefined
    const explicitTarget = layer.target?.() ?? undefined
    const targetMode: TargetMode | undefined = layer.targetMode ?? (hasExplicitTarget ? "focus-within" : undefined)

    const { target: _target, targetMode: _targetMode, ...baseLayer } = layer
    untrack(() => {
      if (!targetMode) {
        replaceLayer(baseLayer)
        return
      }
      if (!hasExplicitTarget) throw new Error("useBindings local bindings need a target accessor")
      // A target that is not mounted yet registers nothing until it is.
      replaceLayer(explicitTarget && { ...baseLayer, target: explicitTarget, targetMode })
    })
  })
}

/**
 * Adapts reactive state to `ReactiveMatcher`, as Solid's `reactiveMatcherFromSignal` does for a signal. Its effect
 * lives in its own root, which unregistering the layer tears down. Pass `predicate` when the value is not a boolean.
 */
export function reactiveMatcher<T>(read: () => T, predicate?: (value: T) => boolean): ReactiveMatcher {
  return {
    get() {
      const value = read()
      return predicate ? predicate(value) : Boolean(value)
    },
    subscribe(onChange) {
      return $effect.root(() => {
        let first = true
        $effect(() => {
          read()
          if (first) {
            first = false
            return
          }
          untrack(onChange)
        })
      })
    },
  }
}
