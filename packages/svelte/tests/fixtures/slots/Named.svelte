<script lang="ts">
  import { mounts } from "./mounts.svelte.js"

  let { label }: { label: string } = $props()
  mounts.count++
</script>

<text>{label}</text>
