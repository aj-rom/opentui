<script lang="ts">
  import { onAnimationTick } from "@opentui/svelte"
  import { rate } from "./rate.svelte.js"

  let count = $state(0)

  onAnimationTick(
    () => rate.fps,
    (_deltaTime, ticks) => (count += ticks),
  )
</script>

<text>{count}</text>
