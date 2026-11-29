<script lang="ts">
  import type { SpanRenderable, TextNodeOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<TextNodeOptions, SpanRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as SpanRenderable
    return () => (ref = undefined)
  }
</script>

<span {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</span>
