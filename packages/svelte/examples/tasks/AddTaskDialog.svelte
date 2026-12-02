<script lang="ts">
  import { Box, Input, Portal, Text } from "@opentui/svelte/components"
  import { theme } from "./theme.js"

  let { onSubmit }: { onSubmit: (title: string) => void } = $props()

  let title = $state("")
</script>

<!-- The Portal draws over the whole board, with the dialog centered in it. -->
<Portal
  position="absolute"
  width="100%"
  height="100%"
  justifyContent="center"
  alignItems="center"
  backgroundColor="#00000099"
>
  <Box
    width={50}
    flexDirection="column"
    border
    borderStyle="rounded"
    borderColor={theme.accent}
    title=" New task "
    backgroundColor={theme.panel}
    padding={1}
  >
    <Input
      bind:value={title}
      placeholder="What needs doing?"
      focused
      backgroundColor={theme.selected}
      focusedBackgroundColor={theme.selected}
      textColor={theme.text}
      onSubmit={() => {
        if (title.trim()) onSubmit(title.trim())
      }}
    />
    <Text fg={theme.muted} marginTop={1}>Enter to add, Esc to cancel</Text>
  </Box>
</Portal>
