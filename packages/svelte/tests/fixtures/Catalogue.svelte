<script lang="ts">
  import type { SelectOption, SelectRenderable, TextRenderable } from "@opentui/core"
  import { A, B, Br, I, Select, Span, Text, U } from "@opentui/svelte/components"

  const options: SelectOption[] = [
    { name: "Alpha", description: "first" },
    { name: "Beta", description: "second" },
  ]

  let href = $state("https://one.example")
  let index = $state(0)
  let text = $state<TextRenderable>()
  let select = $state<SelectRenderable>()

  export const refs = () => ({ index, text, select })
  export const setHref = (next: string) => (href = next)
  export const setIndex = (next: number) => (index = next)
</script>

<box flexDirection="column" width={40} height={12}>
  <Text bind:ref={text}
    >plain <B>bold</B> <I>it</I> <U>un</U> <Span fg="#ff0000">red</Span> <A {href}>link</A><Br />next</Text
  >
  <tab-select options={[{ name: "Tab", description: "" }]} width={20}></tab-select>
  <Select bind:ref={select} bind:selectedIndex={index} {options} width={30} height={4} />
</box>
