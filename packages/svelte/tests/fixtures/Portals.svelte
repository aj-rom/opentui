<script lang="ts">
  import type { BoxRenderable } from "@opentui/core"
  import { Box, Portal, Text } from "@opentui/svelte/components"

  let target = $state<BoxRenderable>()
  let nested = $state<BoxRenderable>()
  let container = $state<BoxRenderable>()
  let shown = $state(true)
  let extra = $state(false)
  let intoTarget = $state(false)

  export const refs = () => ({ target, nested, container })
  export const toggle = () => (shown = !shown)
  export const setExtra = (next: boolean) => (extra = next)
  export const setIntoTarget = (next: boolean) => (intoTarget = next)
</script>

<Box flexDirection="column">
  <Text>before</Text>
  {#if shown}
    <Box bind:ref={nested} flexDirection="column">
      {#if extra}
        <Text id="mid">mid</Text>
      {/if}
      <Portal bind:ref={container} mount={intoTarget ? target : undefined}><Text>portal content</Text></Portal>
      <Text id="tail">tail</Text>
    </Box>
  {/if}
  <Box bind:ref={target} id="target" height={2}></Box>
</Box>
