<script lang="ts">
  import { decodePasteBytes } from "@opentui/core"
  import {
    onBlur,
    onFocus,
    onResize,
    useKeyboard,
    usePaste,
    useSelectionHandler,
    useTerminalDimensions,
  } from "@opentui/svelte"

  let { events }: { events: string[] } = $props()

  const size = useTerminalDimensions()

  useKeyboard((key) => events.push(`${key.eventType}:${key.name}`), { release: true })
  usePaste((event) => events.push(`paste:${decodePasteBytes(event.bytes)}`))
  onResize((width, height) => events.push(`resize:${width}x${height}`))
  onFocus(() => events.push("focus"))
  onBlur(() => events.push("blur"))
  useSelectionHandler(() => events.push("selection"))
</script>

<text>size {size.width}x{size.height}</text>
