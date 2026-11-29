<script lang="ts">
  import type { SvelteElement } from "@opentui/svelte"
  import { forwardFunctionProps, type WrapperProps } from "@opentui/svelte/components"
  import type { GaugeOptions, GaugeRenderable } from "./gauge-renderable.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<GaugeOptions, GaugeRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as GaugeRenderable
    return () => (ref = undefined)
  }
</script>

<gauge {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></gauge>
