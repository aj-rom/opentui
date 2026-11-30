<script lang="ts" generics="TSlots extends object = Record<string, Record<string, unknown>>, K extends keyof TSlots = keyof TSlots">
  import type { PluginErrorEvent, ResolvedSlotRenderer, SlotMode } from "@opentui/core"
  import { untrack, type Snippet } from "svelte"
  import { SvelteMap } from "svelte/reactivity"
  import {
    getProvidedSlotRegistry,
    setPluginContext,
    slotContent,
    type SvelteSlotNode,
    type SvelteSlotRegistry,
  } from "./slots.js"

  type Props = {
    /** Defaults to the registry given to provideSlotRegistry(). */
    registry?: SvelteSlotRegistry<TSlots, any>
    name: K
    mode?: SlotMode
    /** Fallback content: rendered before plugins in append mode, and when no plugin renders in the others. */
    children?: Snippet
    failurePlaceholder?: Snippet<[PluginErrorEvent]>
  } & TSlots[K]

  type Rendered = { id: string; node: SvelteSlotNode; failure?: PluginErrorEvent }

  let {
    registry: registryProp,
    name,
    mode = "append",
    children,
    failurePlaceholder: placeholderProp,
    ...slotProps
  }: Props = $props()

  const provided = getProvidedSlotRegistry()
  const registry = $derived.by(() => {
    const resolved = registryProp ?? provided?.registry
    if (!resolved) throw new Error("[@opentui/svelte] <Slot> needs a registry prop or provideSlotRegistry()")
    return resolved
  })
  const failurePlaceholder = $derived(placeholderProp ?? provided?.options.failurePlaceholder)
  const slotName = $derived(String(name))

  setPluginContext(() => registry.context)

  let version = $state(0)
  $effect(() => {
    const unsubscribe = registry.subscribe(() => version++)
    // A change between the first render and this effect would otherwise be missed.
    untrack(() => version++)
    return unsubscribe
  })

  // A renderer runs once per plugin entry; its component then follows the slot's props.
  let cache = new Map<string, { renderer: unknown; rendered: Rendered }>()

  const rendered = $derived.by(() => {
    version
    const entries = registry.resolveEntries(name) as ResolvedSlotRenderer<SvelteSlotNode, TSlots[K], any>[]
    const next = new Map<string, { renderer: unknown; rendered: Rendered }>()
    const result = entries.map((entry) => {
      const cached = cache.get(entry.id)
      const item = cached?.renderer === entry.renderer ? cached.rendered : untrack(() => invoke(entry))
      next.set(entry.id, { renderer: entry.renderer, rendered: item })
      return item
    })
    cache = next
    return result
  })

  function invoke(entry: ResolvedSlotRenderer<SvelteSlotNode, TSlots[K], any>): Rendered {
    try {
      return { id: entry.id, node: entry.renderer(registry.context, slotProps as TSlots[K]) }
    } catch (error) {
      // Error listeners may set state, which a derived must not do, so the report waits for a microtask.
      const failure: PluginErrorEvent = {
        pluginId: entry.id,
        slot: slotName,
        phase: "render",
        source: "svelte",
        error: error instanceof Error ? error : new Error(String(error)),
        timestamp: Date.now(),
      }
      const currentRegistry = registry
      queueMicrotask(() => currentRegistry.reportPluginError(failure))
      return { id: entry.id, node: null, failure }
    }
  }

  // Failures thrown while a plugin component renders, from its boundary.
  const subtreeFailures = new SvelteMap<string, PluginErrorEvent>()

  function onSubtreeError(id: string, error: unknown): void {
    const failure = registry.reportPluginError({ pluginId: id, slot: slotName, phase: "render", source: "svelte", error })
    subtreeFailures.set(id, failure)
  }

  function onPlaceholderError(failure: PluginErrorEvent, error: unknown): void {
    registry.reportPluginError({
      pluginId: failure.pluginId,
      slot: failure.slot ?? slotName,
      phase: "error_placeholder",
      source: "svelte",
      error,
    })
  }

  const hasOutput = (item: Rendered) => item.node != null || (item.failure !== undefined && !!failurePlaceholder)
</script>

{#snippet failureView(failure: PluginErrorEvent | undefined, fallbackOnFailure: Snippet | undefined)}
  {#if failure && failurePlaceholder}
    <svelte:boundary onerror={(error) => onPlaceholderError(failure, error)}>
      {@render failurePlaceholder(failure)}
      {#snippet failed()}
        {@render fallbackOnFailure?.()}
      {/snippet}
    </svelte:boundary>
  {:else}
    {@render fallbackOnFailure?.()}
  {/if}
{/snippet}

{#snippet entryView(item: Rendered, fallbackOnFailure: Snippet | undefined)}
  {#if item.failure}
    {@render failureView(item.failure, fallbackOnFailure)}
  {:else if item.node}
    <svelte:boundary onerror={(error) => onSubtreeError(item.id, error)}>
      {@const content = slotContent(item.node)!}
      <slot-content><content.component {...slotProps} {...content.props} /></slot-content>
      {#snippet failed()}
        {@render failureView(subtreeFailures.get(item.id), fallbackOnFailure)}
      {/snippet}
    </svelte:boundary>
  {/if}
{/snippet}

<!-- The modes follow the React and Solid slots: a lone winner falls back on failure or empty output. -->
{#if rendered.length === 0}
  {@render children?.()}
{:else if mode === "single_winner" || (mode === "replace" && rendered.length === 1)}
  {#if rendered[0]!.node || rendered[0]!.failure}
    {@render entryView(rendered[0]!, children)}
  {:else}
    {@render children?.()}
  {/if}
{:else if mode === "replace"}
  {#if rendered.some(hasOutput)}
    {#each rendered as item (item.id)}
      {@render entryView(item, undefined)}
    {/each}
  {:else}
    {@render children?.()}
  {/if}
{:else}
  {@render children?.()}
  {#each rendered as item (item.id)}
    {@render entryView(item, undefined)}
  {/each}
{/if}
