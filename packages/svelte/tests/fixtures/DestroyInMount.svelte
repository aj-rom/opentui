<script lang="ts">
  import { useRenderer } from "@opentui/svelte"

  let { ticks }: { ticks: { count: number; cleanedUp: boolean } } = $props()
  const renderer = useRenderer()

  $effect(() => {
    const interval = setInterval(() => ticks.count++, 1)
    renderer.destroy()
    return () => {
      clearInterval(interval)
      ticks.cleanedUp = true
    }
  })
</script>

<text>mounted</text>
