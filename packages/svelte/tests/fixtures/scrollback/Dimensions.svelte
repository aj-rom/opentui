<script lang="ts">
  import { useRenderer, useTerminalDimensions } from "@opentui/svelte"

  const renderer = useRenderer()
  const size = useTerminalDimensions()
</script>

<text>{renderer.width}x{renderer.height}<br />{size.width}x{size.height}</text>
