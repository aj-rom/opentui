<script lang="ts">
  import type { BoxOptions, BoxRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { FocusableWrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: FocusableWrapperProps<BoxOptions, BoxRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as BoxRenderable
    return () => (ref = undefined)
  }
</script>

<box {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>
  {@render children?.()}
</box>
