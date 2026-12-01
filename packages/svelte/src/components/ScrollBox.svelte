<script lang="ts">
  import type { ScrollBoxOptions, ScrollBoxRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { FocusableWrapperProps } from "./types.js"

  let { ref = $bindable(), style, children, ...rest }: FocusableWrapperProps<ScrollBoxOptions, ScrollBoxRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as ScrollBoxRenderable
    return () => (ref = undefined)
  }
</script>

<scrollbox {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}>
  {@render children?.()}
</scrollbox>
