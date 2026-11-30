<script lang="ts" generics="TSlots extends object = Record<string, object>, Path extends keyof TSlots = keyof TSlots">
  import type { SlotTreeErrorEvent } from "@opentui/core"
  import type { Snippet } from "svelte"
  import MountedTreeSlot from "./MountedTreeSlot.svelte"
  import { getProvidedSlotTree, type SvelteSlotTree, type SvelteTreeNode } from "./tree.js"

  type Props = {
    /** Defaults to the tree given to provideSlotTree(). */
    tree?: SvelteSlotTree<TSlots>
    path: Path
    /** What claims at this path render with. Pass a new object, or a reactive one, to update them. */
    input?: TSlots[Path]
    children?: Snippet
    placeholder?: Snippet<[SlotTreeErrorEvent<SvelteTreeNode, any>]>
  }

  let { tree: treeProp, path, input, children, placeholder: placeholderProp }: Props = $props()

  const provided = getProvidedSlotTree()
  const tree = $derived.by(() => {
    const resolved = treeProp ?? provided?.tree
    if (!resolved) throw new Error("[@opentui/svelte] <TreeSlot> needs a tree prop or provideSlotTree()")
    return resolved
  })
  const placeholder = $derived(placeholderProp ?? provided?.options.placeholder)
</script>

<!-- A new path is a new mount. -->
{#key String(path)}
  <MountedTreeSlot {tree} path={String(path)} input={input as object | undefined} {children} {placeholder} />
{/key}
