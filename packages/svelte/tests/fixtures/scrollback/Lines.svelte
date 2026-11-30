<script lang="ts">
  import { useRenderer } from "@opentui/svelte"

  const renderer = useRenderer()
</script>

<text>{Array.from({ length: renderer.height + 1 }, (_, line) => `line ${line}`).join("\n")}</text>
