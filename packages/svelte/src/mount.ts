import type { BaseRenderable, CliRenderer, RenderContext } from "@opentui/core"
import { flushSync, mount, unmount, type Component } from "svelte"
import { rendererContextKey } from "./context.js"
import { SvelteElement } from "./nodes.js"
import svelteRenderer from "./renderer.js"

export interface MountedComponent<Exports> {
  exports: Exports
  unmount(): void
}

/**
 * Mounts `component` into `root` and runs its effects. An error from those effects leaves a mounted tree, with the
 * effects that started still running, so it is unmounted before the error is rethrown.
 */
export function mountComponent<Exports>(
  component: Component<any, any>,
  props: Record<string, any>,
  root: BaseRenderable,
  ctx: RenderContext,
  renderer: CliRenderer,
): MountedComponent<Exports> {
  const exports = mount(component, {
    target: SvelteElement.root(root, ctx),
    renderer: svelteRenderer,
    props,
    context: new Map([[rendererContextKey, renderer]]),
  }) as Exports
  try {
    // Run effects and attachments now, so refs are set once mounting returns.
    flushSync()
  } catch (error) {
    void unmount(exports as Record<string, any>)
    throw error
  }

  let mounted = true
  return {
    exports,
    unmount: () => {
      if (!mounted) return
      mounted = false
      void unmount(exports as Record<string, any>)
    },
  }
}
