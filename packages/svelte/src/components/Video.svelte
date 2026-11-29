<script lang="ts">
  import type { VideoRenderable, VideoRenderableOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<VideoRenderableOptions, VideoRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as VideoRenderable
    return () => (ref = undefined)
  }
</script>

<video {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></video>
