import type { SlotTree, SlotTreeErrorEvent } from "@opentui/core"
import { getContext, setContext, type Snippet } from "svelte"
import type { SvelteSlotNode } from "./slots.js"

/** What a tree slot claim's `render(input)` returns, in the same forms as a plugin slot renderer. */
export type SvelteTreeNode = SvelteSlotNode

export type SvelteSlotTree<TSlots extends object> = SlotTree<SvelteTreeNode, TSlots>

export interface TreeSlotOptions {
  /** Rendered in place of a claim that failed, with the reported failure. */
  placeholder?: Snippet<[SlotTreeErrorEvent<SvelteTreeNode, any>]>
}

interface ProvidedTree {
  tree: SvelteSlotTree<any>
  options: TreeSlotOptions
}

const treeKey = Symbol.for("opentui.svelte.slot-tree")
const parentKey = Symbol.for("opentui.svelte.slot-tree-parent")

/**
 * Makes `tree` the default for every `<TreeSlot>` below this component, in place of Solid's `createTreeSlot(tree)`.
 */
export function provideSlotTree(tree: SvelteSlotTree<any>, options: TreeSlotOptions = {}): void {
  setContext<ProvidedTree>(treeKey, { tree, options })
}

/** @internal */
export function getProvidedSlotTree(): ProvidedTree | undefined {
  return getContext<ProvidedTree | undefined>(treeKey)
}

/** @internal The nearest enclosing tree slot, whose path a nested slot's path must extend. */
export function getSlotParent(): { tree: SvelteSlotTree<any>; path: string } | undefined {
  return getContext(parentKey)
}

/** @internal */
export function setSlotParent(parent: { tree: SvelteSlotTree<any>; path: string }): void {
  setContext(parentKey, parent)
}
