<script lang="ts">
  import type { Component } from "svelte"
  import { useKeyboard } from "@opentui/svelte"
  import { Box, Select, Text } from "@opentui/svelte/components"
  import Counter from "./Counter.svelte"
  import InputDemo from "./InputDemo.svelte"
  import ScrollDemo from "./ScrollDemo.svelte"
  import TaskBoard from "./tasks/TaskBoard.svelte"

  const examples: { name: string; description: string; component: Component }[] = [
    { name: "Counter", description: "State, keyboard input and markup updates", component: Counter },
    { name: "Input", description: "bind:value, bind:ref and paste", component: InputDemo },
    { name: "Scroll", description: "A ScrollBox of 1000 rows with an each block", component: ScrollDemo },
    { name: "Task board", description: "Tabs, a list, a detail pane, a Portal dialog and animation", component: TaskBoard },
  ]

  let current = $state<(typeof examples)[number]>()
  let selectedIndex = $state(0)

  useKeyboard((key) => {
    if (key.name !== "escape") return
    // An example that handles Escape itself, such as closing a dialog, prevents its default. Listeners run in the
    // order they subscribed, so check after they all have.
    queueMicrotask(() => {
      if (!key.defaultPrevented) current = undefined
    })
  })
</script>

{#if current}
  <Box style={{ flexDirection: "column", flexGrow: 1 }}>
    <Text fg="#888888" flexShrink={0}>{current.name} - Esc to go back, Ctrl+C to quit</Text>
    <current.component />
  </Box>
{:else}
  <Box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
    <Text>OpenTUI Svelte examples - Enter to open, Ctrl+C to quit</Text>
    <Select
      options={examples.map(({ name, description }) => ({ name, description }))}
      bind:selectedIndex
      onSelect={(index) => (current = examples[index])}
      focused
      flexGrow={1}
      marginTop={1}
    />
  </Box>
{/if}
