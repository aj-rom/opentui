<script lang="ts">
  import type { LinkOptions, LinkRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: WrapperProps<LinkOptions, LinkRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as LinkRenderable
    return () => (ref = undefined)
  }
</script>

<a {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>{@render children?.()}</a>
