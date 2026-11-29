<script lang="ts">
  import type { BoldSpanRenderable, TextNodeOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<TextNodeOptions, BoldSpanRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as BoldSpanRenderable
    return () => (ref = undefined)
  }
</script>

<b {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</b>
