<script lang="ts">
  import type { MarkdownOptions, MarkdownRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<MarkdownOptions, MarkdownRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as MarkdownRenderable
    return () => (ref = undefined)
  }
</script>

<markdown {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></markdown>
