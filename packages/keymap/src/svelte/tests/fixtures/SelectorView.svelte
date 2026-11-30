<script lang="ts">
  import type { BoxRenderable } from "@opentui/core"
  import { onDestroy } from "svelte"
  import { useBindings, useKeymap, useKeymapSelector } from "@opentui/keymap/svelte"
  import { Box } from "@opentui/svelte/components"
  import { refs } from "./refs.js"

  let first = $state<BoxRenderable>()
  let second = $state<BoxRenderable>()
  const activeKeys = useKeymapSelector((keymap) => keymap.getActiveKeys())

  const offCommands = useKeymap().registerLayer({
    commands: [
      { name: "first", run() {} },
      { name: "second", run() {} },
    ],
  })
  onDestroy(offCommands)

  useBindings(() => ({ targetMode: "focus-within", target: () => first, bindings: [{ key: "x", cmd: "first" }] }))
  useBindings(() => ({ targetMode: "focus-within", target: () => second, bindings: [{ key: "y", cmd: "second" }] }))

  $effect(() => {
    refs.first = first
    refs.second = second
  })
</script>

<box width={24} height={8} flexDirection="column">
  <text>Active: {activeKeys.current.map((key) => key.stroke.name).join(",") || "<none>"}</text>
  <Box bind:ref={first} width={8} height={2} focusable focused />
  <Box bind:ref={second} width={8} height={2} focusable />
</box>
