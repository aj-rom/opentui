<script lang="ts">
  import { useKeyboard } from "@opentui/svelte"

  let count = $state(0)

  useKeyboard((key) => {
    if (key.name === "up") count++
    if (key.name === "down") count--
  })
</script>

<box border padding={1} width={40} flexDirection="column">
  <text>Count: <b>{count}</b></text>
  <text fg={count < 0 ? "#FF6666" : "#66FF66"}>{count < 0 ? "negative" : "zero or more"}</text>
  <text fg="#888888">Up/Down to change</text>
</box>
