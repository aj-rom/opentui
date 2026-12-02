<script lang="ts">
  import { theme } from "./theme.js"

  let { hints }: { hints: [key: string, action: string][] } = $props()
</script>

<text fg={theme.muted} paddingLeft={1}>
  {#each hints as [key, action] (key)}<span fg={theme.accent}>{key}</span> {action}{"   "}{/each}
</text>
