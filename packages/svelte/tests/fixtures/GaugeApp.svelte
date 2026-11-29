<script lang="ts">
  import type { GaugeRenderable } from "./gauge-renderable.js"
  import Gauge from "./Gauge.svelte"

  let level = $state(3)
  let gauge = $state<GaugeRenderable>()

  export const getGauge = () => gauge
  export const setLevel = (next: number) => (level = next)
</script>

<Gauge bind:ref={gauge} {level} width={10} height={1} />
