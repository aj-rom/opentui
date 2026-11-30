<script lang="ts">
  import type { ResolvedSlotClaim, SlotTreeErrorEvent } from "@opentui/core"
  import { onDestroy, untrack, type Snippet } from "svelte"
  import { SvelteMap } from "svelte/reactivity"
  import { slotContent } from "./slots.js"
  import { getSlotParent, setSlotParent, type SvelteSlotTree, type SvelteTreeNode } from "./tree.js"

  type Entry = ResolvedSlotClaim<SvelteTreeNode, any>

  let {
    tree,
    path,
    input = {},
    children,
    placeholder,
  }: {
    tree: SvelteSlotTree<any>
    path: string
    input?: object
    children?: Snippet
    placeholder?: Snippet<[SlotTreeErrorEvent<SvelteTreeNode, any>]>
  } = $props()

  // Mount and subscribe while initialising, as Solid's slot does: a claim can mount a nested slot while this one
  // renders, and that changes this slot's placements before any effect has run.
  const parent = getSlotParent()
  const mounted = untrack(() => ({ tree, path }))
  onDestroy(mounted.tree.mount(mounted.path, { within: parent?.tree === mounted.tree ? parent.path : undefined }))
  setSlotParent(mounted)

  let version = $state(0)
  // A change can arrive while this slot renders, from a claim that mounts a nested slot. Svelte drops a bump made
  // while the effect that reads it runs, so the bump repeats once that render has finished.
  onDestroy(
    mounted.tree.subscribe(() => {
      version++
      queueMicrotask(() => version++)
    }),
  )
  const placed = $derived.by(() => {
    version
    return mounted.tree.placed(mounted.path)
  })

  const failures = new SvelteMap<Entry, SlotTreeErrorEvent<SvelteTreeNode, any>>()

  // A claim renders once; its component then follows the input.
  const render = (entry: Entry) => slotContent(untrack(() => entry.claim.render(input as never)))

  // While a change waits, a claim the tree no longer places here never mounts, as in Solid's slot.
  function stillPlaced(entry: Entry): boolean {
    const now = untrack(() => mounted.tree.placed(mounted.path))
    return now.replace === entry || [now.before, now.prepend, now.append, now.after].some((list) => list.includes(entry))
  }

  function onClaimError(entry: Entry, error: unknown): void {
    failures.set(entry, mounted.tree.reportError(entry, mounted.path, error))
  }

  function onPlaceholderError(entry: Entry, error: unknown): void {
    mounted.tree.reportError(entry, mounted.path, error, "placeholder")
  }
</script>

{#snippet claimView(entry: Entry)}
  {#if stillPlaced(entry)}
  <svelte:boundary onerror={(error) => onClaimError(entry, error)}>
    {@const content = render(entry)}
    {#if content}
      <slot-content><content.component {...input} {...content.props} /></slot-content>
    {/if}
    {#snippet failed()}
      {@const failure = failures.get(entry)}
      {#if failure && placeholder}
        <svelte:boundary onerror={(error) => onPlaceholderError(entry, error)}>
          {@render placeholder(failure)}
          {#snippet failed()}{/snippet}
        </svelte:boundary>
      {/if}
    {/snippet}
  </svelte:boundary>
  {/if}
{/snippet}

<!-- before, then the replace claim or prepend, the children and append, then after. -->
{#each placed.before as entry (entry)}
  {@render claimView(entry)}
{/each}
{#if placed.replace}
  {#key placed.replace}
    {@render claimView(placed.replace)}
  {/key}
{:else}
  {#each placed.prepend as entry (entry)}
    {@render claimView(entry)}
  {/each}
  {@render children?.()}
  {#each placed.append as entry (entry)}
    {@render claimView(entry)}
  {/each}
{/if}
{#each placed.after as entry (entry)}
  {@render claimView(entry)}
{/each}
