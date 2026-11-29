<script lang="ts">
  import type { TextOptions, TextRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<TextOptions, TextRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as TextRenderable
    return () => (ref = undefined)
  }
</script>

<text {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</text>
