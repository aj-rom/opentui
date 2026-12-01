<script lang="ts">
  import { ScrollBox } from "@opentui/svelte/components"

  const rows = Array.from({ length: 1000 }, (_, index) => index + 1)
</script>

<!-- Rows use lowercase elements, which cost less than components in a long list. -->
<ScrollBox
  focused
  style={{
    flexGrow: 1,
    rootOptions: { backgroundColor: "#24283b", border: true },
    viewportOptions: { backgroundColor: "#1a1b26" },
    scrollbarOptions: { showArrows: true, trackOptions: { foregroundColor: "#7aa2f7", backgroundColor: "#414868" } },
  }}
>
  {#each rows as row (row)}
    <box width="100%" padding={1} marginBottom={1} backgroundColor={row % 2 === 0 ? "#292e42" : "#2f3449"}>
      <text>Box {row}</text>
    </box>
  {/each}
</ScrollBox>
