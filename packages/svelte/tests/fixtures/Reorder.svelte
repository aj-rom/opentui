<script lang="ts">
  import type { BoxRenderable } from "@opentui/core"
  import type { SvelteElement } from "@opentui/svelte"

  let items = $state(["a", "b", "c"])
  let list = $state<BoxRenderable>()

  export const getList = () => list
  export const setItems = (next: string[]) => (items = next)

  const setList = (node: SvelteElement) => {
    list = node.renderable as BoxRenderable
  }
</script>

<box flexDirection="column" {@attach setList}>
  {#each items as item (item)}
    <box id={`item-${item}`} height={1}><text>{item}</text></box>
  {/each}
</box>
<text>{#each items as item (item)}<span>{item}</span>{/each}</text>
