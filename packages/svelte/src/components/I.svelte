<script lang="ts">
  import type { ItalicSpanRenderable, TextNodeOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<TextNodeOptions, ItalicSpanRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as ItalicSpanRenderable
    return () => (ref = undefined)
  }
</script>

<i {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</i>
