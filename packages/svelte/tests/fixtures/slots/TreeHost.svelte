<script lang="ts">
  import type { SlotTreeErrorEvent } from "@opentui/core"
  import { provideSlotTree, TreeSlot, type SvelteSlotTree } from "@opentui/svelte"

  type Scenario = "nested" | "single" | "plain" | "escape"

  let { tree, scenario, withPlaceholder = false }: { tree: SvelteSlotTree<any>; scenario: Scenario; withPlaceholder?: boolean } =
    $props()

  let user = $state("ava")
  let shown = $state(true)

  // svelte-ignore state_referenced_locally
  provideSlotTree(tree, { placeholder: withPlaceholder ? placeholder : undefined })

  export const setUser = (next: string) => (user = next)
  export const hide = () => (shown = false)
</script>

{#snippet placeholder(failure: SlotTreeErrorEvent<any, any>)}
  <text>({failure.owner})</text>
{/snippet}

<box flexDirection="row">
  {#if shown}
    {#if scenario === "nested"}
      <TreeSlot path="footer" input={{ user }}>
        <TreeSlot path="footer.status"><text>status</text></TreeSlot>
      </TreeSlot>
    {:else if scenario === "escape"}
      <TreeSlot path="footer" input={{ user }}>
        <TreeSlot path="other" />
      </TreeSlot>
    {:else}
      <TreeSlot path="footer" input={{ user }} />
    {/if}
  {/if}
</box>
