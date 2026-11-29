<script lang="ts">
  import type { PluginErrorEvent, SlotMode } from "@opentui/core"
  import { createSvelteSlotRegistry, provideSlotRegistry, Slot, useRenderer } from "@opentui/svelte"

  type Slots = { statusbar: { user: string }; sidebar: { user: string } }

  let { placeholder = "none" }: { placeholder?: "none" | "works" | "throws" } = $props()

  const registry = createSvelteSlotRegistry<Slots, { appName: string }>(useRenderer(), { appName: "demo" })
  provideSlotRegistry(registry)

  let mode = $state<SlotMode>("append")
  let name = $state<keyof Slots>("statusbar")
  let user = $state("sam")

  export const getRegistry = () => registry
  export const setMode = (next: SlotMode) => (mode = next)
  export const setName = (next: keyof Slots) => (name = next)
  export const setUser = (next: string) => (user = next)
</script>

{#snippet works(failure: PluginErrorEvent)}
  <text>failed {failure.pluginId}</text>
{/snippet}

{#snippet throws(_failure: PluginErrorEvent)}
  {(() => {
    throw new Error("placeholder exploded")
  })()}
{/snippet}

<box flexDirection="column">
  <Slot
    {name}
    {mode}
    {user}
    failurePlaceholder={placeholder === "works" ? works : placeholder === "throws" ? throws : undefined}
  >
    <text>fallback</text>
  </Slot>
</box>
