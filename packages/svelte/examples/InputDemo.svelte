<script lang="ts">
  import type { InputRenderable } from "@opentui/core"
  import { usePaste } from "@opentui/svelte"
  import { Box, Input, Text } from "@opentui/svelte/components"

  let input = $state<InputRenderable>()
  let name = $state("")
  let submitted = $state<string[]>([])

  // The focused input reads keys itself; a paste reaches it through the renderer's paste event.
  usePaste((event) => input?.handlePaste(event))
</script>

<Box style={{ border: true, padding: 1, flexDirection: "column", width: 50 }}>
  <Text>Name: {name}</Text>
  <Input
    bind:ref={input}
    bind:value={name}
    placeholder="Type a name and press Enter"
    focused
    onSubmit={(text) => {
      submitted = [...submitted, text]
      name = ""
    }}
  />
  {#each submitted as entry, index (index)}
    <Text fg="#888888">Submitted: {entry}</Text>
  {/each}
</Box>
