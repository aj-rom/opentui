import {
  isTextNodeRenderable,
  setRenderableProp,
  TextNodeRenderable,
  TextRenderable,
  type BaseRenderable,
  type RenderContext,
} from "@opentui/core"
import { getRenderableConstructor } from "./catalogue.js"

/*
 * Svelte builds and fills elements before they are attached anywhere, and it uses comments and blank text nodes as
 * anchors. These nodes mirror Svelte's tree. An element gets its renderable once it joins a tree that is tied to a
 * render context, and blank text and comments never reach the native tree.
 */

export type SvelteChild = SvelteElement | SvelteText | SvelteComment
export type SvelteContainer = SvelteElement | SvelteFragment

// Children are a linked list, so Svelte's sibling walks and anchored inserts take constant time.
abstract class ChildLinks {
  parent: SvelteContainer | null = null
  prev: SvelteChild | null = null
  next: SvelteChild | null = null
}

export class SvelteFragment {
  readonly kind = "fragment"
  readonly parent = null
  firstChild: SvelteChild | null = null
  lastChild: SvelteChild | null = null
}

export class SvelteComment extends ChildLinks {
  readonly kind = "comment"

  constructor(public data: string) {
    super()
  }
}

export class SvelteText extends ChildLinks {
  readonly kind = "text"
  native: TextNodeRenderable | null = null

  constructor(public data: string) {
    super()
  }
}

export class SvelteElement extends ChildLinks {
  readonly kind = "element"
  firstChild: SvelteChild | null = null
  lastChild: SvelteChild | null = null
  readonly props = new Map<string, unknown>()
  readonly listeners = new Map<string, Set<Listener>>()
  ctx: RenderContext | null = null
  private _renderable: BaseRenderable | null = null

  constructor(readonly name: string) {
    super()
  }

  /** The element's renderable, or `null` until the element joins a mounted tree. */
  get renderable(): BaseRenderable | null {
    return this._renderable
  }

  static root(renderable: BaseRenderable, ctx: RenderContext): SvelteElement {
    const root = new SvelteElement("#root")
    root._renderable = renderable
    root.ctx = ctx
    return root
  }

  /** @internal */
  materialize(ctx: RenderContext): boolean {
    if (this._renderable) return false
    const Renderable = getRenderableConstructor(this.name)
    if (!Renderable) throw new Error(`[@opentui/svelte] Unknown element <${this.name}>`)
    this.ctx = ctx
    this._renderable = new Renderable(ctx, { id: nextId(this.name) })
    for (const [name, value] of this.props) applyProp(this._renderable, name, value, undefined)
    return true
  }
}

export type SvelteNode = SvelteContainer | SvelteChild

const idCounters = new Map<string, number>()

function nextId(name: string): string {
  const next = (idCounters.get(name) ?? 0) + 1
  idCounters.set(name, next)
  return `${name}-${next}`
}

let warnedStyleString = false

function applyProp(renderable: BaseRenderable, name: string, value: unknown, prev: unknown): void {
  // Svelte adds a scoping class when a component has a <style> block; renderables have no classes.
  if (name === "class") return
  // Svelte turns `style` on elements into a string. Objects only survive as props of the wrapper components.
  if (name === "style" && typeof value === "string") {
    if (!warnedStyleString) {
      warnedStyleString = true
      console.warn(
        "[@opentui/svelte] `style` on a lowercase element arrives as a string; use flat props or <Box style>",
      )
    }
    return
  }
  setRenderableProp(renderable, name, value, prev)
}

type Listener = (...args: unknown[]) => unknown

/**
 * Svelte can add several listeners for one event, for example `onMouseDown` and an `on()` call in an attachment. A
 * renderable takes one handler per event prop, so the prop holds a dispatcher that calls every listener in order.
 */
export function addListener(element: SvelteElement, type: string, listener: Listener): void {
  let listeners = element.listeners.get(type)
  if (!listeners) {
    const set = new Set<Listener>()
    listeners = set
    element.listeners.set(type, set)
    setProp(element, `on${type}`, (...args: unknown[]) => {
      let result: unknown
      for (const current of [...set]) result = current(...args)
      return result
    })
  }
  listeners.add(listener)
}

export function removeListener(element: SvelteElement, type: string, listener: Listener): void {
  const listeners = element.listeners.get(type)
  if (!listeners?.delete(listener) || listeners.size > 0) return
  element.listeners.delete(type)
  setProp(element, `on${type}`, undefined)
}

export function setProp(element: SvelteElement, name: string, value: unknown): void {
  const prev = element.props.get(name)
  if (value === undefined) element.props.delete(name)
  else element.props.set(name, value)
  if (element.renderable) applyProp(element.renderable, name, value, prev)
}

function canHoldText(renderable: BaseRenderable | null): boolean {
  return renderable instanceof TextRenderable || isTextNodeRenderable(renderable)
}

function isBlank(text: string): boolean {
  return text.trim() === ""
}

function orphanTextError(text: string, parent: SvelteElement): Error {
  return new Error(`[@opentui/svelte] Text "${text}" must be inside <text>, found inside <${parent.name}>`)
}

function nativeOf(node: SvelteChild): BaseRenderable | null {
  if (node.kind === "element") return node.renderable
  if (node.kind === "text") return node.native
  return null
}

/** The native node that `node` must be placed before: the first later sibling that reached the native tree. */
function nativeAnchor(node: SvelteChild): BaseRenderable | undefined {
  for (let sibling = node.next; sibling; sibling = sibling.next) {
    const native = nativeOf(sibling)
    if (native) return native
  }
  return undefined
}

function placeNative(parent: SvelteElement, native: BaseRenderable, node: SvelteChild): void {
  const anchor = nativeAnchor(node)
  if (anchor) parent.renderable!.insertBefore(native, anchor)
  else parent.renderable!.add(native)
}

/** Gives `node` and its unmounted descendants native nodes under the mounted `parent`. */
function attach(parent: SvelteElement, node: SvelteChild): void {
  if (node.kind === "comment") return

  if (node.kind === "text") {
    if (!canHoldText(parent.renderable)) {
      if (!isBlank(node.data)) throw orphanTextError(node.data, parent)
      // Blank text that moved out of a <text> leaves its native node behind.
      detachNative(node)
      node.native = null
      return
    }
    node.native ??= TextNodeRenderable.fromString(node.data, { id: nextId("text-node") })
    placeNative(parent, node.native, node)
    return
  }

  const created = node.materialize(parent.ctx!)
  const renderable = node.renderable!
  // Core reports these as invalid children with a warning, which hides where the mistake is.
  if (isTextNodeRenderable(renderable) && !canHoldText(parent.renderable)) {
    throw new Error(`[@opentui/svelte] <${node.name}> must be inside <text>, found inside <${parent.name}>`)
  }
  if (!isTextNodeRenderable(renderable) && canHoldText(parent.renderable)) {
    throw new Error(`[@opentui/svelte] <${node.name}> cannot be inside <${parent.name}>; only text and spans can`)
  }
  placeNative(parent, renderable, node)
  // An element that already had a renderable kept its native children while it moved.
  if (created) for (let child = node.firstChild; child; child = child.next) attach(node, child)
}

function detachVirtual(node: SvelteChild): void {
  const parent = node.parent
  if (!parent) return
  if (node.prev) node.prev.next = node.next
  else parent.firstChild = node.next
  if (node.next) node.next.prev = node.prev
  else parent.lastChild = node.prev
  node.parent = node.prev = node.next = null
}

function linkBefore(parent: SvelteContainer, node: SvelteChild, anchor: SvelteChild | null): void {
  // An anchor that is not a child of `parent` appends, as an index lookup that missed did before.
  const before = anchor?.parent === parent ? anchor : null
  node.parent = parent
  node.next = before
  node.prev = before ? before.prev : parent.lastChild
  if (node.prev) node.prev.next = node
  else parent.firstChild = node
  if (before) before.prev = node
  else parent.lastChild = node
}

function detachNative(node: SvelteChild): void {
  const native = nativeOf(node)
  native?.parent?.remove(native)
}

function insertChild(parent: SvelteContainer, child: SvelteChild, anchor: SvelteChild | null): void {
  // Placing a node before itself leaves it where it is.
  if (child === anchor) return
  detachVirtual(child)
  linkBefore(parent, child, anchor)
  if (parent.kind === "element" && parent.renderable) attach(parent, child)
  else detachNative(child)
}

export function insert(parent: SvelteContainer, node: SvelteNode, anchor: SvelteChild | null): void {
  if (node.kind !== "fragment") {
    insertChild(parent, node, anchor)
    return
  }
  // Inserting a fragment moves its children and leaves it empty.
  for (let child = node.firstChild; child; child = node.firstChild) {
    detachVirtual(child)
    insertChild(parent, child, anchor)
  }
}

export function remove(node: SvelteChild): void {
  detachVirtual(node)
  detachNative(node)
  // Svelte calls remove only for nodes it discards (moves go through insert), so the subtree is destroyed now. That
  // also stops work a renderable started, such as an image load, as soon as its block is gone.
  if (node.kind === "element") node.renderable?.destroyRecursively()
}

export function setText(node: SvelteText | SvelteComment, text: string): void {
  node.data = text
  if (node.kind === "comment") return
  if (node.native) {
    node.native.replace(text, 0)
    return
  }
  const parent = node.parent
  if (parent?.kind === "element" && parent.renderable && !canHoldText(parent.renderable) && !isBlank(text)) {
    throw orphanTextError(text, parent)
  }
}
