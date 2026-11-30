<script lang="ts">
  import { onDestroy } from "svelte"

  let { onCleanup }: { onCleanup: () => void } = $props()

  // svelte-ignore state_referenced_locally
  onDestroy(onCleanup)
</script>

<box>
  <text>partial</text>
  {(() => {
    throw new Error("node failed")
  })()}
</box>
