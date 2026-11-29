<script lang="ts">
  import type { LineNumberOptions, LineNumberRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<LineNumberOptions, LineNumberRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as LineNumberRenderable
    return () => (ref = undefined)
  }
</script>

<line-number {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>
  {@render children?.()}
</line-number>
