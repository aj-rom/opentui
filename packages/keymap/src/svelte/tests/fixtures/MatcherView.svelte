<!-- Without runes this would compile in legacy mode, where mutating the imported counter makes it reactive. -->
<svelte:options runes />

<script lang="ts">
  import { onDestroy } from "svelte"
  import { reactiveMatcher, useBindings, useKeymap, useKeymapSelector } from "@opentui/keymap/svelte"
  import { counters } from "./counters.js"
  import { shared } from "./state.svelte.js"

  const offCommands = useKeymap().registerLayer({
    commands: [{ name: "guarded", run: () => shared.calls.push("guarded") }],
  })
  onDestroy(offCommands)

  const activeKeys = useKeymapSelector((keymap) => keymap.getActiveKeys())

  useBindings(() => ({
    enabled: reactiveMatcher(() => {
      counters.reads++
      return shared.enabled
    }),
    bindings: [{ key: "x", cmd: "guarded" }],
  }))
</script>

<text>Active: {activeKeys.current.map((key) => key.stroke.name).join(",") || "<none>"}</text>
