<script lang="ts">
  import type { TextNodeOptions, UnderlineSpanRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<TextNodeOptions, UnderlineSpanRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as UnderlineSpanRenderable
    return () => (ref = undefined)
  }
</script>

<u {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</u>
