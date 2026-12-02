<script lang="ts">
  import { onAnimationTick } from "@opentui/svelte"
  import { theme } from "./theme.js"

  let { value, total, width = 24 }: { value: number; total: number; width?: number } = $props()

  const target = $derived(total === 0 ? 0 : value / total)
  // The bar eases toward its target, and the tick stops once it gets there.
  let shown = $state(0)
  onAnimationTick(
    () => (Math.abs(target - shown) > 0.001 ? 60 : undefined),
    (deltaTime) => {
      const step = Math.min(1, deltaTime / 120)
      shown = Math.abs(target - shown) < 0.002 ? target : shown + (target - shown) * step
    },
  )

  const filled = $derived(Math.round(shown * width))
</script>

<text
  ><span fg={theme.done}>{"━".repeat(filled)}</span><span fg={theme.border}>{"━".repeat(width - filled)}</span>
  <span fg={theme.muted}>{value}/{total} done</span></text
>
