<script lang="ts">
  import type { TabSelectRenderableOptions, TabSelectRenderable, TabSelectOption } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { FocusableWrapperProps } from "./types.js"

  type Props = FocusableWrapperProps<TabSelectRenderableOptions, TabSelectRenderable> & {
    /** Bind with `bind:selectedIndex` to follow the highlighted option. */
    selectedIndex?: number
    onChange?: (index: number, option: TabSelectOption | null) => void
    onSelect?: (index: number, option: TabSelectOption | null) => void
  }

  let { ref = $bindable(), selectedIndex = $bindable(0), style, onChange, ...rest }: Props = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as TabSelectRenderable
    return () => (ref = undefined)
  }

  const handleChange = (index: number, option: TabSelectOption | null) => {
    selectedIndex = index
    onChange?.(index, option)
  }
</script>

<tab-select
  {...style}
  {...rest}
  {selectedIndex}
  onChange={handleChange}
  {@attach attachRef}
  {@attach forwardFunctionProps(rest)}
></tab-select>
