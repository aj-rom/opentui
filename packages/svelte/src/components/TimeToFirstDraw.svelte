<script lang="ts">
  import type { TimeToFirstDrawOptions, TimeToFirstDrawRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<TimeToFirstDrawOptions, TimeToFirstDrawRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as TimeToFirstDrawRenderable
    return () => (ref = undefined)
  }
</script>

<time-to-first-draw {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></time-to-first-draw>
