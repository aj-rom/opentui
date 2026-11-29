<script lang="ts">
  import { useTimeline } from "@opentui/svelte"

  const timeline = useTimeline({ autoplay: false })

  export const getTimeline = () => timeline
</script>

<text>timeline</text>
