<script lang="ts">
  import type { TextRenderable } from "@opentui/core"
  import { Box, Text } from "@opentui/svelte/components"

  let { label = "Count" }: { label?: string } = $props()

  let count = $state(0)
  let show = $state(true)
  let shown = $state<TextRenderable>()

  export const getShown = () => shown
  export const increment = () => count++
  export const toggle = () => (show = !show)
</script>

<Box style={{ border: true, width: 20, height: 5, flexDirection: "column" }} onMouseDown={increment}>
  <Text>{label}: {count}</Text>
  {#if show}
    <Text bind:ref={shown}>shown</Text>
  {/if}
</Box>
