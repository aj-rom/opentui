<script lang="ts">
  import type { SelectRenderableOptions, SelectRenderable, SelectOption } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { FocusableWrapperProps } from "./types.js"

  type Props = FocusableWrapperProps<SelectRenderableOptions, SelectRenderable> & {
    /** Bind with `bind:selectedIndex` to follow the highlighted option. */
    selectedIndex?: number
    onChange?: (index: number, option: SelectOption | null) => void
    onSelect?: (index: number, option: SelectOption | null) => void
  }

  let { ref = $bindable(), selectedIndex = $bindable(0), style, onChange, ...rest }: Props = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as SelectRenderable
    return () => (ref = undefined)
  }

  const handleChange = (index: number, option: SelectOption | null) => {
    selectedIndex = index
    onChange?.(index, option)
  }
</script>

<select
  {...style}
  {...rest}
  {selectedIndex}
  onChange={handleChange}
  {@attach attachRef}
  {@attach forwardFunctionProps(rest)}
></select>
