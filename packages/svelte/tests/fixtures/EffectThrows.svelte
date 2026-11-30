<script lang="ts">
  let { ticks }: { ticks: { count: number; cleanedUp: boolean } } = $props()

  $effect(() => {
    const interval = setInterval(() => ticks.count++, 1)
    return () => {
      clearInterval(interval)
      ticks.cleanedUp = true
    }
  })

  $effect(() => {
    throw new Error("effect failed")
  })
</script>

<text>mounted</text>
