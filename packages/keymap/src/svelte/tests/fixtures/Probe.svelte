<script lang="ts">
  import { useKeymap } from "@opentui/keymap/svelte"
  import { probed } from "./probed.js"

  probed.push(useKeymap(), useKeymap())
</script>

<box width={10} height={4}></box>
