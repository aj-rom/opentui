/// <reference path="./src/elements.d.ts" preserve="true" />
import { CliRenderer, createCliRenderer, engine, type CliRendererConfig } from "@opentui/core"
import { createTestRenderer, type TestRendererOptions } from "@opentui/core/testing"
import { flushSync, mount, unmount, type Component } from "svelte"
import { rendererContextKey } from "./src/context.js"
import { SvelteElement } from "./src/nodes.js"
import svelteRenderer from "./src/renderer.js"

type AnyProps = Record<string, any>

export interface MountedApp<Exports> {
  /** What the root component exports from its `<script>`. */
  exports: Exports
  /** Unmounts the component. Destroying the renderer also unmounts it. */
  unmount(): void
}

function mountInto<Props extends AnyProps, Exports extends AnyProps>(
  renderer: CliRenderer,
  component: Component<Props, Exports>,
  props: Props,
  ownsRenderer: boolean,
): MountedApp<Exports> {
  engine.attach(renderer)

  let exports: Exports | undefined
  let mounting = true
  let destroyed = false
  let mounted = true

  const unmountApp = () => {
    if (!mounted || !exports) return
    mounted = false
    renderer.off("destroy", onDestroy)
    void unmount(exports)
  }
  // The renderer can be destroyed while the component mounts, for example from an effect. Unmounting then waits
  // until mount returns, so the component is never torn down halfway through mounting.
  const onDestroy = () => {
    destroyed = true
    if (!mounting) unmountApp()
  }
  renderer.once("destroy", onDestroy)

  try {
    exports = mount(component, {
      target: SvelteElement.root(renderer.root, renderer.root.ctx),
      renderer: svelteRenderer,
      props,
      context: new Map([[rendererContextKey, renderer]]),
    }) as Exports
    // Run effects and attachments now, so refs are set when render() resolves.
    flushSync()
  } catch (error) {
    renderer.off("destroy", onDestroy)
    // A renderer this call created would otherwise keep the terminal in raw mode.
    if (ownsRenderer) renderer.destroy()
    throw error
  } finally {
    mounting = false
  }

  if (destroyed) unmountApp()
  return { exports, unmount: unmountApp }
}

/** Mounts `component` into a renderer, creating one from `rendererOrConfig` when given a config. */
export async function render<Props extends AnyProps, Exports extends AnyProps = {}>(
  component: Component<Props, Exports>,
  props: Props = {} as Props,
  rendererOrConfig: CliRenderer | CliRendererConfig = {},
): Promise<MountedApp<Exports> & { renderer: CliRenderer }> {
  const renderer =
    rendererOrConfig instanceof CliRenderer ? rendererOrConfig : await createCliRenderer(rendererOrConfig)
  return { ...mountInto(renderer, component, props, !(rendererOrConfig instanceof CliRenderer)), renderer }
}

/** Mounts `component` into a test renderer. */
export async function testRender<Props extends AnyProps, Exports extends AnyProps = {}>(
  component: Component<Props, Exports>,
  props: Props = {} as Props,
  options: TestRendererOptions = {},
) {
  const setup = await createTestRenderer(options)
  return { ...setup, ...mountInto(setup.renderer, component, props, true) }
}

export { useRenderer } from "./src/context.js"
export * from "./src/hooks.svelte.js"
export * from "./src/plugins/slots.js"
export { default as Slot } from "./src/plugins/Slot.svelte"
export * from "./src/plugins/tree.js"
export { default as TreeSlot } from "./src/plugins/TreeSlot.svelte"
export { extend, type RenderableConstructor } from "./src/catalogue.js"
export type { SvelteElement } from "./src/nodes.js"
