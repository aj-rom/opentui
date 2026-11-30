<script lang="ts">
  import type { Component } from "svelte"
  import { provideKeymap } from "@opentui/keymap/svelte"
  import { shared } from "./state.svelte.js"

  let { keymap, view: View }: { keymap: Parameters<typeof provideKeymap>[0]; view: Component } = $props()

  // svelte-ignore state_referenced_locally
  provideKeymap(keymap)
</script>

{#if shared.visible}
  <View />
{/if}
