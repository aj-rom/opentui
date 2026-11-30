import {
  createSlotRegistry,
  type CliRenderer,
  type Plugin,
  type PluginContext,
  type PluginErrorEvent,
  type SlotMode,
  type SlotRegistry,
  type SlotRegistryOptions,
} from "@opentui/core"
import { getContext, setContext, type Component, type Snippet } from "svelte"

export type { SlotMode }

/**
 * What a Svelte slot renderer or tree slot claim returns: a component, or a component with props of its own, which
 * the slot renders with its props or input, or nothing. A renderer runs once per plugin, so the component reacts to
 * prop changes itself; `props` carries what Solid's renderers close over in JSX, such as a label.
 */
export type SvelteSlotContent = Component<any> | { component: Component<any>; props?: Record<string, unknown> }

export type SvelteSlotNode = SvelteSlotContent | null | undefined

/** @internal */
export function slotContent(
  node: SvelteSlotNode,
): { component: Component<any>; props: Record<string, unknown> } | null {
  if (!node) return null
  // A component is a function, so the two forms never overlap.
  if (typeof node === "function") return { component: node, props: {} }
  return { component: node.component, props: node.props ?? {} }
}

export type SveltePlugin<TSlots extends object, TContext extends PluginContext = PluginContext> = Plugin<
  SvelteSlotNode,
  TSlots,
  TContext
>

export type SvelteSlotRegistry<TSlots extends object, TContext extends PluginContext = PluginContext> = SlotRegistry<
  SvelteSlotNode,
  TSlots,
  TContext
>

export interface SvelteSlotOptions {
  /** Rendered in place of a plugin that failed, with the reported failure. */
  failurePlaceholder?: Snippet<[PluginErrorEvent]>
}

/** The renderer's Svelte slot registry. Like Solid's, there is one per renderer; a second call must pass the same context. */
export function createSvelteSlotRegistry<TSlots extends object, TContext extends PluginContext = PluginContext>(
  renderer: CliRenderer,
  context: TContext,
  options: SlotRegistryOptions = {},
): SvelteSlotRegistry<TSlots, TContext> {
  return createSlotRegistry<SvelteSlotNode, TSlots, TContext>(renderer, "svelte:slot-registry", context, options)
}

const registryKey = Symbol.for("opentui.svelte.slot-registry")
const pluginContextKey = Symbol.for("opentui.svelte.plugin-context")

interface ProvidedRegistry {
  registry: SvelteSlotRegistry<any, any>
  options: SvelteSlotOptions
}

/**
 * Makes `registry` the default for every `<Slot>` below this component, so they need only a `name`. This replaces
 * Solid's `createSlot(registry)`: Svelte has no public way to build a component with a prop bound in.
 */
export function provideSlotRegistry(registry: SvelteSlotRegistry<any, any>, options: SvelteSlotOptions = {}): void {
  setContext<ProvidedRegistry>(registryKey, { registry, options })
}

/** @internal */
export function getProvidedSlotRegistry(): ProvidedRegistry | undefined {
  return getContext<ProvidedRegistry | undefined>(registryKey)
}

/** @internal */
export function setPluginContext(read: () => unknown): void {
  setContext(pluginContextKey, read)
}

/** The context of the slot registry whose `<Slot>` rendered this plugin component. */
export function usePluginContext<TContext extends PluginContext = PluginContext>(): Readonly<TContext> {
  const read = getContext<(() => TContext) | undefined>(pluginContextKey)
  if (!read) throw new Error("[@opentui/svelte] usePluginContext() must be called in a component a <Slot> rendered")
  return read()
}
