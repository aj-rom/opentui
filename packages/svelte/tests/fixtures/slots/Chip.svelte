<script lang="ts">
  import { onDestroy, onMount } from "svelte"
  import { log } from "./log.js"

  let { label }: { label: string } = $props()

  onMount(() => log.push(`+${label}`))
  onDestroy(() => log.push(`-${label}`))
</script>

<text>{label}</text>
