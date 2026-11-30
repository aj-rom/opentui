<script lang="ts">
  import type { BoxRenderable } from "@opentui/core"
  import { onDestroy } from "svelte"
  import { useBindings, useKeymap } from "@opentui/keymap/svelte"
  import { Box } from "@opentui/svelte/components"
  import { shared } from "./state.svelte.js"

  let target = $state<BoxRenderable>()

  const offCommands = useKeymap().registerLayer({
    commands: [{ name: "target", run: () => shared.calls.push("target") }],
  })
  onDestroy(offCommands)

  useBindings(() => ({ targetMode: "focus-within", target: () => target, bindings: [{ key: "x", cmd: "target" }] }))
</script>

<box width={20} height={6}>
  <Box bind:ref={target} width={8} height={3} focusable focused={shared.active === "first"} />
  <Box width={8} height={3} focusable focused={shared.active === "second"} />
</box>
