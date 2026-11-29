<script lang="ts">
  import type { BaseRenderable, BoxOptions, BoxRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  type Props = WrapperProps<BoxOptions, BoxRenderable> & {
    /** Where the content renders. Defaults to the renderer's root. Bind it to a ref to render into an element. */
    mount?: BaseRenderable
  }

  let { ref = $bindable(), mount, style, children, ...rest }: Props = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as BoxRenderable
    return () => (ref = undefined)
  }
</script>

<portal {...style} {...rest} {mount} {@attach attachRef} {@attach forwardFunctionProps(rest)}
  >{@render children?.()}</portal
>
