<script lang="ts">
  import type { InputRenderable } from "@opentui/core"
  import { Box, Input, Text } from "@opentui/svelte/components"

  let name = $state("")
  let input = $state<InputRenderable>()

  export const getInput = () => input
  export const getName = () => name
  export const setName = (next: string) => (name = next)
</script>

<Box flexDirection="column" width={30} height={4}>
  <Input bind:ref={input} bind:value={name} width={20} placeholder="name" />
  <Text>Hello {name}</Text>
</Box>
