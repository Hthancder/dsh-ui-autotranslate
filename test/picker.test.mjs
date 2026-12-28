// Regression tests for the element-picker selector helpers in client.js.
// The browser module is plain JS; extract the pure DOM-selector region and run
// it against a tiny DOM shim that understands the selectors buildSelector emits.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
const start = source.indexOf('        function cssEscape(value) {')
const end = source.indexOf('        function describePickTarget(element) {', start)
assert.ok(start >= 0 && end > start, 'selector helper region exists')
const region = source.slice(start, end)

class FakeElement {
  constructor(doc, tag, { id = '', cls = '', text = '' } = {}) {
    this.ownerDocument = doc
    this.nodeType = 1
    this.localName = tag
    this.id = id
    this._cls = cls
    this.text = text
    this.children = []
    this.parentElement = null
  }
  get className() { return this._cls }
  getAttribute(name) {
    if (name === 'class') return this._cls || null
    if (name === 'id') return this.id || null
    return null
  }
  appendChild(child) {
    child.parentElement = this
    this.children.push(child)
    return child
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 10, height: 10 } }
  get isConnected() {
    let node = this
    while (node.parentElement) node = node.parentElement
    return node === this.ownerDocument.documentElement
  }
}

function unescapeIdent(value) { return value.replace(/\\(.)/g, '$1') }

function matchesCompound(el, rawPart, root) {
  const part = rawPart.trim()
  if (part === ':root') return el === root
  let rest = part
  const tagMatch = rest.match(/^([a-zA-Z][\w-]*|\*)/)
  if (tagMatch) {
    if (tagMatch[1] !== '*' && el.localName !== tagMatch[1]) return false
    rest = rest.slice(tagMatch[0].length)
  }
  const idMatch = rest.match(/^#((?:\\.|[^.#:])+)/)
  if (idMatch) {
    if (el.id !== unescapeIdent(idMatch[1])) return false
    rest = rest.slice(idMatch[0].length)
  }
  for (;;) {
    const classMatch = rest.match(/^\.((?:\\.|[^.#:])+)/)
    if (!classMatch) break
    const name = unescapeIdent(classMatch[1])
    if (!el._cls.split(/\s+/).filter(Boolean).includes(name)) return false
    rest = rest.slice(classMatch[0].length)
  }
  for (;;) {
    const notMatch = rest.match(/^:not\(\.((?:\\.|[^)])+)\)/)
    if (!notMatch) break
    if (el._cls.split(/\s+/).filter(Boolean).includes(unescapeIdent(notMatch[1]))) return false
    rest = rest.slice(notMatch[0].length)
  }
  const nthMatch = rest.match(/^:nth-of-type\((\d+)\)/)
  if (nthMatch) {
    if (!el.parentElement) return false
    const siblings = el.parentElement.children.filter(child => child.localName === el.localName)
    if (siblings[Number(nthMatch[1]) - 1] !== el) return false
    rest = rest.slice(nthMatch[0].length)
  }
  return rest.length === 0
}

class FakeDocument {
  constructor() {
    this.documentElement = new FakeElement(this, 'html')
    this.body = new FakeElement(this, 'body')
    this.documentElement.appendChild(this.body)
  }
  all() {
    const list = []
    const walk = node => { list.push(node); for (const child of node.children) walk(child) }
    walk(this.documentElement)
    return list
  }
  querySelectorAll(selector) {
    const parts = selector.split(' > ').map(part => part.trim())
    let candidates = this.all().filter(el => matchesCompound(el, parts[0], this.documentElement))
    for (let index = 1; index < parts.length; index += 1) {
      const next = []
      for (const candidate of candidates) {
        for (const child of candidate.children) {
          if (matchesCompound(child, parts[index], this.documentElement) && !next.includes(child)) next.push(child)
        }
      }
      candidates = next
    }
    return candidates
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null }
  getElementById(id) { return this.all().find(el => el.id === id) ?? null }
}

function mount() {
  const doc = new FakeDocument()
  const api = new Function('window', 'document', `${region}\nreturn { buildSelector, similarGroupFor, isUniqueSelector, groupPartFor, cssEscape }`)({}, doc)
  const add = (parent, tag, attrs) => {
    const element = new FakeElement(doc, tag, attrs)
    parent.appendChild(element)
    return element
  }
  return { doc, api, add }
}

test('unique selector stays unique; repeated siblings resolve to one optional group', () => {
  const { api, add, doc } = mount()
  const list = add(doc.body, 'div', { id: 'list' })
  const buttons = [0, 1, 2].map((i) => add(list, 'button', { cls: 'copy', text: `Copy ${i}` }))
  const unique = api.buildSelector(buttons[0])
  assert.equal(unique, '#list > button:nth-of-type(1)')
  assert.equal(api.isUniqueSelector(doc, unique, buttons[0]), true)
  const group = api.similarGroupFor(buttons[0])
  assert.equal(group.selector, '#list > button.copy')
  assert.equal(group.matches.length, 3)
  assert.deepEqual([...group.matches], buttons)
})

test('repeated cards across separate wrappers become one class-aware group', () => {
  const { api, add, doc } = mount()
  const spans = []
  for (let i = 0; i < 2; i += 1) {
    const card = add(doc.body, 'div', { cls: 'card' })
    const row = add(card, 'div', { cls: 'row' })
    spans.push(add(row, 'span', { cls: 'label', text: `Nhãn ${i}` }))
  }
  const group = api.similarGroupFor(spans[0])
  assert.equal(group.selector, 'body > div.card > div.row > span.label')
  assert.equal(group.matches.length, 2)
  assert.deepEqual([...group.matches], spans)
})

test('different classes and unrelated id containers are not merged into a group', () => {
  const { api, add, doc } = mount()
  const listA = add(doc.body, 'div', { id: 'listA' })
  const a1 = add(listA, 'button', { cls: 'copy' })
  add(listA, 'button', { cls: 'copy' })
  add(listA, 'span', { cls: 'copy' })
  const listB = add(doc.body, 'div', { id: 'listB' })
  add(listB, 'button', { cls: 'copy' })
  const group = api.similarGroupFor(a1)
  assert.equal(group.matches.length, 2)
  assert.ok(!group.matches.includes(listB.children[0]), 'same class outside the id anchor stays out')
  assert.ok(!group.matches.some((match) => match.localName !== 'button'), 'different tag stays out')
})

test('the widest same-signature ancestor group is selected and body has no group', () => {
  const { api, add, doc } = mount()
  const list = add(doc.body, 'div', { cls: 'list' })
  const groupA = add(list, 'div', { cls: 'card' })
  const innerA = [0, 1].map(() => add(groupA, 'span', { cls: 'label' }))
  const groupB = add(list, 'div', { cls: 'card' })
  add(groupB, 'span', { cls: 'label' })
  const group = api.similarGroupFor(innerA[0])
  assert.equal(group.matches.length, 3)
  assert.deepEqual([...group.matches], [innerA[0], innerA[1], groupB.children[0]])
  assert.equal(api.similarGroupFor(doc.body).matches.length, 0)
})

test('identical siblings with a differing state class are not grouped', () => {
  const { api, add, doc } = mount()
  const list = add(doc.body, 'div', { id: 'list' })
  const first = add(list, 'button', { cls: 'copy' })
  add(list, 'button', { cls: 'copy' })
  const active = add(list, 'button', { cls: 'copy active' })
  const group = api.similarGroupFor(first)
  assert.equal(group.matches.length, 2)
  assert.ok(!group.matches.includes(active))
  assert.equal(group.selector, '#list > button.copy:not(.active)')
})

test('group lookup is one structural query per new element and cached after that', () => {
  const { api, add, doc } = mount()
  const list = add(doc.body, 'div', { id: 'list' })
  const buttons = [0, 1, 2].map(() => add(list, 'button', { cls: 'copy' }))
  let queries = 0
  const original = doc.querySelectorAll.bind(doc)
  doc.querySelectorAll = (selector) => { queries += 1; return original(selector) }
  const first = api.similarGroupFor(buttons[0])
  assert.equal(first.matches.length, 3)
  assert.equal(queries, 1, 'nearest-id anchor + one class-aware query, no ancestor probing')
  queries = 0
  const second = api.similarGroupFor(buttons[1])
  assert.equal(second.matches.length, 3)
  assert.equal(queries, 0, 'other members of the same repeated group hit the WeakMap cache')
})

test('an element with no repeated ancestor shape skips the group query entirely', () => {
  const { api, add, doc } = mount()
  const toolbar = add(doc.body, 'div', { cls: 'toolbar' })
  const button = add(toolbar, 'button', { cls: 'unique-action' })
  let queries = 0
  const original = doc.querySelectorAll.bind(doc)
  doc.querySelectorAll = (selector) => { queries += 1; return original(selector) }
  const group = api.similarGroupFor(button)
  assert.equal(group.matches.length, 0)
  assert.equal(queries, 0)
})
