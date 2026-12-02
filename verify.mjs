/**
 * Standalone verification harness for the projects widget client half.
 *
 * Loads client.js with a fake Module Loader, a stub React (with per-mount hook
 * state so visibility toggles, sorting and expansion can be exercised) and fake
 * Client services. It proves the factory parses, `apply` registers only the
 * sidebar footer widget, the three chat categories drive the counters, the
 * status chips toggle independently, sorting opens a choice control, and the
 * strip collapses and restores its previous state.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8')

/* ---------- stub React with per-mount hook state ---------- */

const hookStates = []
let hookIndex = 0

function callComponent(component, props) {
  hookIndex = 0
  return component(props)
}

function flatten(children, out) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue
    if (Array.isArray(child)) flatten(child, out)
    else if (typeof child === 'object' && typeof child.type !== 'undefined') render(child, out)
    else out.push(String(child))
  }
}

function render(element, out = []) {
  if (element === null || element === undefined) return out
  const { type, props } = element
  const children = element.children ?? []
  if (typeof type === 'function') {
    const merged = { ...props }
    if (children.length === 1) merged.children = children[0]
    else if (children.length > 1) merged.children = children
    const rendered = callComponent(type, merged)
    if (rendered && typeof rendered === 'object') render(rendered, out)
    return out
  }
  flatten(children, out)
  if (typeof props?.children !== 'undefined') flatten([props.children], out)
  return out
}

const React = {
  createElement(type, props, ...children) {
    return { type, props: props ?? {}, children }
  },
  useState(initial) {
    const index = hookIndex
    hookIndex += 1
    if (hookStates.length <= index) hookStates[index] = typeof initial === 'function' ? initial() : initial
    return [
      hookStates[index],
      next => {
        hookStates[index] = typeof next === 'function' ? next(hookStates[index]) : next
      },
    ]
  },
  useEffect() {},
  useLayoutEffect() {},
  useMemo(factory) {
    return factory()
  },
  useCallback(fn) {
    return fn
  },
  useRef(value) {
    return { current: value }
  },
  useSyncExternalStore(_subscribe, getSnapshot) {
    return getSnapshot()
  },
}

/** Collect concrete elements by className, expanding function components. */
function collectByClass(element, className, out = []) {
  if (element === null || element === undefined) return out
  if (Array.isArray(element)) {
    for (const child of element) collectByClass(child, className, out)
    return out
  }
  if (typeof element !== 'object') return out
  if (typeof element.type === 'function') {
    const merged = { ...element.props }
    const children = element.children ?? []
    if (children.length === 1) merged.children = children[0]
    else if (children.length > 1) merged.children = children
    collectByClass(callComponent(element.type, merged), className, out)
    return out
  }
  if (element.props && typeof element.props.className === 'string' && element.props.className.split(/\s+/).includes(className)) out.push(element)
  for (const child of element.children ?? []) collectByClass(child, className, out)
  return out
}

/* ---------- fake browser storage and Client services ---------- */

const storage = new Map()
globalThis.localStorage = {
  getItem(key) {
    return storage.has(key) ? storage.get(key) : null
  },
  setItem(key, value) {
    storage.set(key, String(value))
  },
  removeItem(key) {
    storage.delete(key)
  },
}

function createStore(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(next) {
      value = typeof next === 'function' ? next(value) : next
      for (const listener of [...listeners]) listener()
    },
  }
}

const now = Date.now()
const workspaces = createStore({
  items: [
    { workspaceId: 'ws-a', path: 'C:\\projects\\alpha', title: 'alpha', sessionIds: ['s-run', 's-done', 's-blank', 's-archived'], createdAt: '', updatedAt: '' },
    { workspaceId: 'ws-b', path: 'C:\\projects\\beta', title: 'beta', sessionIds: ['s-other'], createdAt: '', updatedAt: '' },
    { workspaceId: 'ws-empty', path: 'C:\\projects\\idle', title: 'idle', sessionIds: [], createdAt: '', updatedAt: '' },
  ],
  archivedSessionIds: ['s-archived'],
  pinnedSessionIds: ['s-done'],
  state: 'ready',
  phase: 'ready',
  error: null,
})

const sessions = createStore({
  ids: ['s-run', 's-done', 's-other', 's-blank', 's-archived', 's-child', 's-loose'],
  byId: {
    's-run': { id: 's-run', displayTitle: 'Fix the sidebar entry', running: true, blank: false, updatedAt: now - 2 * 60000, retainedBy: { mainView: 1 } },
    's-done': { id: 's-done', displayTitle: 'Generated the report', running: false, blank: false, updatedAt: now - 3 * 3600000, retainedBy: {} },
    's-other': { id: 's-other', displayTitle: 'Rebuilt the index', running: false, blank: false, updatedAt: now - 26 * 3600000, retainedBy: {} },
    's-blank': { id: 's-blank', displayTitle: 'New session', running: false, blank: true, updatedAt: now - 1000, retainedBy: {} },
    's-archived': { id: 's-archived', displayTitle: 'Archived alpha', running: false, blank: false, updatedAt: now - 5000, retainedBy: {} },
    's-child': { id: 's-child', displayTitle: 'Subagent child', running: false, blank: false, updatedAt: now - 6000, retainedBy: {}, origin: 'subagent', parentId: 's-run' },
    's-loose': { id: 's-loose', displayTitle: 'Loose session', running: false, blank: false, updatedAt: now - 4 * 86400000, retainedBy: {} },
  },
  phase: 'ready',
  projectionsBySession: {},
})

/** Renderer-provided live status: one approval, one running, two finished. */
const approvalAnswers = []
const approvalRequest = {
  kind: 'approval',
  key: 'approval-1',
  toolName: 'shell',
  reason: 'Run tests',
  answerable: true,
  answer(outcome) {
    approvalAnswers.push(outcome)
    return Promise.resolve()
  },
}
const statuses = new Map([
  ['s-run', { running: true, completionUnread: false }],
  ['s-done', { running: false, pendingInteraction: approvalRequest, completionUnread: false }],
  ['s-other', { running: false, completionUnread: true }],
  ['s-loose', { running: false, completionUnread: false }],
])
const useSessionStatus = selector => selector(statuses)

const opened = { sessions: [], workspaces: [] }
const created = []
const workspaceCalls = []
const effects = []
const registrations = []
let locale = 'ru'
let dictionaries = {}

const ctx = {
  effect(callback) {
    const dispose = callback()
    effects.push(dispose)
    return () => {}
  },
  on(_event, _listener) {
    return () => {}
  },
  slots: {
    inject(_key, callback) {
      callback()
      return () => {}
    },
    register(options, component) {
      registrations.push({ options, component })
      return () => {}
    },
    entriesOfSlot(name) {
      return registrations
        .filter(entry => entry.options.name === name)
        .map(entry => ({ options: entry.options, registrant: 'verify' }))
    },
  },
  locale: {
    register(namespace, next) {
      dictionaries[namespace] = next
      return () => {}
    },
    bind(namespace) {
      return (key, vars) => {
        const template = dictionaries[namespace]?.[locale]?.[key] ?? dictionaries[namespace]?.en[key] ?? key
        return typeof template === 'string'
          ? template.replace(/\{(\w+)\}/g, (_all, name) => String(vars?.[name] ?? `{${name}}`))
          : template
      }
    },
  },
  sessions: {
    list: sessions,
    search: async () => ({ ok: true, value: { items: [{ sessionId: 's-other', snippet: '…text match…' }], hasMore: false } }),
    rename: async (id, title) => {
      workspaceCalls.push(['renameSession', id, title])
    },
  },
  workspaces: {
    list: workspaces,
    create: async request => {
      created.push(request.path)
      return { workspaceId: 'ws-new', path: request.path, title: 'new' }
    },
    rename: async (id, title) => {
      workspaceCalls.push(['renameWorkspace', id, title])
      return { workspaceId: id, title }
    },
    pinSession: async id => {
      workspaceCalls.push(['pin', id])
    },
    unpinSession: async id => {
      workspaceCalls.push(['unpin', id])
    },
    archiveSession: async id => {
      workspaceCalls.push(['archive', id])
    },
    unarchiveSession: async id => {
      workspaceCalls.push(['unarchive', id])
    },
    delete: async id => {
      workspaceCalls.push(['delete', id])
    },
    insertBefore: async (id, beforeId) => {
      workspaceCalls.push(['insertBefore', id, beforeId])
    },
    insertSessionBefore: async (workspaceId, sessionId, beforeSessionId) => {
      workspaceCalls.push(['insertSessionBefore', workspaceId, sessionId, beforeSessionId])
    },
  },
  uiWorkspace: {
    openSession(id) {
      opened.sessions.push(id)
    },
    openWorkspace(id) {
      opened.workspaces.push(id)
    },
    async pickDirectory() {
      return 'C:\\projects\\picked'
    },
  },
  get(name) {
    if (name !== 'remote') return undefined
    return {
      session: {
        openWorkspacePath: async request => {
          workspaceCalls.push(['openPath', request.path, request.action])
          return { ok: true }
        },
      },
    }
  },
}

/* ---------- load the bundle ---------- */

let factory
const loader = {
  load(definition) {
    if (definition.id !== '@local/projects-board') throw new Error('unexpected bundle id: ' + definition.id)
    factory = definition.factory
  },
}

const run = new Function('window', 'require', source)
run({ __ModuleLoader__: loader }, name => {
  if (name === 'react') return React
  throw new Error('unexpected require: ' + name)
})
if (typeof factory !== 'function') throw new Error('the bundle registered no factory')

const localRequire = name => {
  if (name === 'react') return React
  throw new Error('unexpected require: ' + name)
}

const failures = []
const check = (condition, message) => {
  if (!condition) failures.push(message)
}

const plugin = factory(localRequire)
plugin.apply(ctx)

/* ---------- registrations ---------- */

check(Array.isArray(plugin.inject), 'plugin.inject should be an array')
for (const service of ['slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace']) {
  check(plugin.inject.includes(service), `plugin.inject should declare ${service}`)
}
check(registrations.length === 5, 'the bundle should register both native row seats, the own browser and the panel settings section with its icon, got ' + registrations.length)
const panelRegistration = registrations.find(entry => entry.options.id === 'projects-board-panel' && entry.options.name === 'settings.section')
const panelIconRegistration = registrations.find(entry => entry.options.id === 'projects-board-panel' && entry.options.name === 'settings.section.icon')
check(registrations.some(entry => entry.options.name === 'sidebar.footer.action') === false, 'the footer widget must stay unregistered')
check(panelRegistration !== undefined, 'a panel settings.section registration is required')
check(panelRegistration?.options.id === 'projects-board-panel', 'panel settings section id mismatch')
check(panelIconRegistration?.options.id === 'projects-board-panel', 'panel settings icon id mismatch')
check(registrations.some(entry => entry.options.name === 'main') === false, 'main panel must stay unregistered')
check(registrations.some(entry => entry.options.name === 'sidebar.panellist') === false, 'sidebar.panellist must stay unregistered')

const testApi = plugin.__test
const footerTools = testApi.tools()
const footComponent = testApi.footer
const footProps = { ...footerTools, useSessionStatus }

/* ---------- helpers ---------- */

function renderFooter() {
  hookIndex = 0
  return footComponent({ ...footProps, wide: true })
}

const mountFooter = () => {
  hookStates.length = 0
  storage.clear()
  return renderFooter()
}

const projectNames = element => collectByClass(element, 'dsb-projectName').map(node => String(node.children[0]))
const chips = element => collectByClass(element, 'dsb-chip')
const chipByTone = (element, tone) => chips(element).find(chip => chip.props['data-tone'] === tone)
const chipCounts = element => collectByClass(element, 'dsb-chipCount').map(node => String(node.children[0]))
const text = element => render(element).join(' | ')

/* ---------- initial widget ---------- */

let widget = mountFooter()
check(widget !== null, 'footer widget should render while projects exist')
check(text(widget).includes('Проекты'), 'footer title missing')
check(text(widget).includes('Все'), 'footer "All" control missing')
check(text(widget).includes('alpha'), 'footer project missing')
check(text(widget).includes('beta'), 'footer second project missing')
check(text(widget).includes('Без проекта'), 'footer ungrouped project missing')
check(text(widget).includes('Generated the report'), 'attention project should start expanded with its chats')
check(text(widget).includes('Fix the sidebar entry'), 'expanded project should list its running chat')
check(projectNames(widget).length === 3, 'footer should list every project, got ' + projectNames(widget).length)
check(chips(widget).length === 4, 'footer should render four non-zero status chips, got ' + chips(widget).length)
check(JSON.stringify(chipCounts(widget)) === JSON.stringify(['1', '1', '1', '1']), 'chips should count attention/running/unread/read projects, got ' + JSON.stringify(chipCounts(widget)))
for (const tone of ['attention', 'running', 'unread', 'finished']) {
  const chip = chipByTone(widget, tone)
  check(chip !== undefined, `${tone} chip missing`)
  check(chip?.props['data-visible'] === 'true', `${tone} chip should be visible by default`)
  check(chip?.props['aria-pressed'] === 'true', `${tone} chip should report pressed by default`)
}
check(chipByTone(widget, 'error') === undefined, 'a zero error chip should stay out of the header')
check(text(widget).includes('Rebuilt the index'), 'an unread finished project should start expanded')
check(collectByClass(widget, 'dsb-newBadge').length === 0, 'no duplicated “new” text badge should remain')
check(collectByClass(widget, 'dsb-count').some(node => node.props['data-tone'] === 'unread'), 'the project should show a green unread count')
const unreadChats = collectByClass(widget, 'dsb-chat').filter(node => node.props['data-unread'] === 'true')
check(unreadChats.length >= 1, 'the unread finished chat should be marked, got ' + unreadChats.length)
check(chipByTone(widget, 'unread')?.props['data-tone'] === 'unread', 'the unread chip should be separate from the read chip')
check(chipByTone(widget, 'finished')?.props['data-tone'] === 'finished', 'the read chip should be separate from the unread chip')

/* ---------- error colour plumbing ---------- */

statuses.set('s-other', { running: false, failed: true, completionUnread: true })
const failedView = renderFooter()
check(text(failedView).includes('ошибка'), 'a failed chat should show the error label')
check(chipByTone(failedView, 'error')?.props['data-tone'] === 'error', 'a failed chat should produce the error chip')
check(chipByTone(failedView, 'unread') === undefined, 'the unread chip should disappear while the only unread chat is failed')
check(collectByClass(failedView, 'dsb-dot').some(node => node.props['data-tone'] === 'error'), 'a failed chat should use the error dot')
check(collectByClass(failedView, 'dsb-count').some(node => node.props['data-tone'] === 'error'), 'a project with a failed chat should show an error count')
statuses.set('s-other', { running: false, completionUnread: true })

/* ---------- inline approval ---------- */

check(collectByClass(widget, 'dsb-approval').length === 1, 'a pending approval should render the approval banner')
check(collectByClass(widget, 'dsb-approvalDot').length === 1, 'a pending approval should mark the widget title')
check(text(widget).includes('Требуется разрешение: alpha'), 'the approval banner should name the workspace')
check(text(widget).includes('Generated the report · shell'), 'the approval banner should name the chat and tool in the second line')
const allowButton = collectByClass(widget, 'dsb-approvalAllow')[0]
const rejectButton = collectByClass(widget, 'dsb-approvalReject')[0]
check(allowButton !== undefined && rejectButton !== undefined, 'the approval banner should offer allow and reject')
allowButton.props.onClick()
check(approvalAnswers[0] === 'allowed-once', 'the allow button should answer allowed-once, got ' + JSON.stringify(approvalAnswers))
rejectButton.props.onClick()
check(approvalAnswers[1] === 'rejected', 'the reject button should answer rejected, got ' + JSON.stringify(approvalAnswers))

/* ---------- sort control is a choice, not a cycle ---------- */

const sortButton = collectByClass(widget, 'dsb-footSort')[0]
check(sortButton !== undefined, 'the widget should render a sort button')
check(sortButton?.props['aria-expanded'] === 'false', 'the sort menu should start closed')
sortButton.props.onClick()
const openMenu = renderFooter()
const menuItems = collectByClass(openMenu, 'dsb-menuItem')
check(menuItems.length === 5, 'the sort menu should offer five modes, got ' + menuItems.length)
check(collectByClass(openMenu, 'dsb-footSort')[0].props['aria-expanded'] === 'true', 'the sort menu should report itself open')
const byNameItem = menuItems.find(item => render(item).join('').includes('По названию'))
check(byNameItem !== undefined, 'the sort menu should include the name mode')
byNameItem.props.onClick()
const byName = renderFooter()
const collate = (left, right) => left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' })
const expectedNames = ['alpha', 'beta', 'Без проекта'].sort(collate)
check(JSON.stringify(projectNames(byName)) === JSON.stringify(expectedNames), 'name ordering wrong: ' + JSON.stringify(projectNames(byName)) + ' vs ' + JSON.stringify(expectedNames))
check(collectByClass(byName, 'dsb-menu').length === 0, 'selecting a sort mode should close the menu')
footProps.sort.set('chats')
const byChats = renderFooter()
check(projectNames(byChats)[0] === 'alpha', 'chat-count ordering should lead with the project holding most chats, got ' + JSON.stringify(projectNames(byChats)))
footProps.sort.set('state')

/* ---------- status visibility: independent toggles ---------- */

widget = renderFooter()
const finished = chipByTone(widget, 'finished')
finished.props.onClick()
const withoutFinished = renderFooter()
check(projectNames(withoutFinished).length === 2, 'hiding read finished chats should keep the waiting and unread projects, got ' + projectNames(withoutFinished).length)
check(JSON.stringify(projectNames(withoutFinished)) === JSON.stringify(['alpha', 'beta']), 'the remaining projects should be alpha and beta, got ' + JSON.stringify(projectNames(withoutFinished)))
check(chipByTone(withoutFinished, 'finished')?.props['data-visible'] === 'false', 'read chip should report hidden')
check(chipByTone(withoutFinished, 'unread')?.props['data-visible'] === 'true', 'hiding read finished must not hide unread')
check(chipByTone(withoutFinished, 'attention')?.props['data-visible'] === 'true', 'hiding read finished must not hide attention')
check(chipByTone(withoutFinished, 'running')?.props['data-visible'] === 'true', 'hiding read finished must not hide running')
check(JSON.stringify(chipCounts(withoutFinished)) === JSON.stringify(['1', '1', '1', '1']), 'chip counters should keep their totals while a status is hidden')

chipByTone(withoutFinished, 'unread').props.onClick()
const withoutUnread = renderFooter()
check(projectNames(withoutUnread).length === 1, 'hiding unread chats should leave only the project with visible chats, got ' + projectNames(withoutUnread).length)
check(projectNames(withoutUnread)[0] === 'alpha', 'the remaining project should be alpha, got ' + JSON.stringify(projectNames(withoutUnread)))
check(chipByTone(withoutUnread, 'unread')?.props['data-visible'] === 'false', 'unread chip should report hidden')
check(chipByTone(withoutUnread, 'finished')?.props['data-visible'] === 'false', 'read chip should stay hidden')

chipByTone(withoutUnread, 'attention').props.onClick()
const withoutAttention = renderFooter()
check(projectNames(withoutAttention).length === 1, 'hiding attention should leave the running project, got ' + projectNames(withoutAttention).length)
check(chipByTone(withoutAttention, 'attention')?.props['data-visible'] === 'false', 'attention chip should report hidden')

chipByTone(withoutAttention, 'running').props.onClick()
const emptyView = renderFooter()
check(projectNames(emptyView).length === 0, 'hiding every status with chats should empty the list')
check(text(emptyView).includes('Нет чатов с выбранными статусами'), 'empty visibility state should explain itself')
check(chips(emptyView).length === 4, 'chips must remain while the list is empty')
const allControl = collectByClass(emptyView, 'dsb-footAll')[0]
check(allControl !== undefined, 'the All reset should remain available')
allControl.props.onClick()
const restoredAll = renderFooter()
check(projectNames(restoredAll).length === 3, 'the All reset should restore every status, got ' + projectNames(restoredAll).length)
for (const tone of ['attention', 'running', 'unread', 'finished']) {
  check(chipByTone(restoredAll, tone)?.props['data-visible'] === 'true', `${tone} should be visible after All reset`)
}

/* ---------- expansion and name jump ---------- */

const chevrons = collectByClass(restoredAll, 'dsb-projectChevron')
check(chevrons.length === 3, 'every project row should carry an expand control, got ' + chevrons.length)
chevrons[2].props.onClick()
const expandedSecond = renderFooter()
check(text(expandedSecond).includes('Loose session'), 'expanding the third project should reveal its chat')
check(opened.sessions.length === 0, 'expanding must not navigate')

const openers = collectByClass(expandedSecond, 'dsb-projectOpen')
check(openers.length === 3, 'every project name should open its newest chat, got ' + openers.length)
openers[0].props.onClick()
check(opened.sessions.length === 1, 'name click must open one chat, got ' + JSON.stringify(opened.sessions))
check(opened.sessions[0] === 's-done', 'name click should open the waiting chat first, got ' + opened.sessions[0])
opened.sessions.length = 0

/* ---------- collapse to a status strip and restore ---------- */

const titleControl = collectByClass(expandedSecond, 'dsb-footTitle')[0]
check(titleControl !== undefined, 'the widget title should act as the collapse control')
titleControl.props.onClick()
const collapsed = renderFooter()
check(collectByClass(collapsed, 'dsb-project').length === 0, 'collapsed widget must hide the project list')
check(chips(collapsed).length === 4, 'collapsed strip must keep the non-zero counters')
check(collectByClass(collapsed, 'dsb-footSort').length === 0, 'collapsed strip should hide the sort control')
check(collectByClass(collapsed, 'dsb-footAll').length === 0, 'collapsed strip should hide the filter reset')
check(collectByClass(collapsed, 'dsb-footExpandAll').length === 0, 'collapsed strip should hide expand-all')
check(text(collapsed).includes('Проекты'), 'collapsed strip should keep its title')
check(collectByClass(collapsed, 'dsb-footTitle')[0].props['aria-expanded'] === 'false', 'collapsed title should report itself collapsed')

/* a counter click while collapsed expands and toggles that status */
const collapsedFinished = chipByTone(collapsed, 'finished')
collapsedFinished.props.onClick()
const expandedByChip = renderFooter()
check(collectByClass(expandedByChip, 'dsb-project').length === 2, 'a counter click in the strip should expand with its visibility applied, got ' + collectByClass(expandedByChip, 'dsb-project').length)
check(chipByTone(expandedByChip, 'finished')?.props['data-visible'] === 'false', 'the strip counter should toggle its status')
collectByClass(expandedByChip, 'dsb-footAll')[0].props.onClick()
const backToAll = renderFooter()
check(projectNames(backToAll).length === 3, 'the All reset should clear the strip filter')

/* ---------- persistence ---------- */

chipByTone(backToAll, 'finished').props.onClick()
renderFooter()
check(storage.get('projects-board:visible') !== undefined, 'visibility should persist under the plugin prefix')
hookStates.length = 0
const remounted = renderFooter()
check(projectNames(remounted).length === 2, 'a remount should read the saved visibility, got ' + projectNames(remounted).length)
check(chipByTone(remounted, 'finished')?.props['data-visible'] === 'false', 'the remount should keep read finished hidden')
collectByClass(remounted, 'dsb-footAll')[0].props.onClick()
renderFooter()

/* ---------- expand all / collapse all ---------- */

const beforeExpandAll = renderFooter()
const expandAllControl = collectByClass(beforeExpandAll, 'dsb-footExpandAll')[0]
check(expandAllControl !== undefined, 'the widget should render an expand-all control')
const expandedCount = element =>
  collectByClass(element, 'dsb-projectChevron').filter(node => node.props['aria-expanded'] === 'true').length
check(expandedCount(beforeExpandAll) === 2, 'default expansion should open the waiting and unread projects, got ' + expandedCount(beforeExpandAll))
expandAllControl.props.onClick()
const allOpen = renderFooter()
check(expandedCount(allOpen) === 3, 'expand-all should open every project, got ' + expandedCount(allOpen))
check(collectByClass(allOpen, 'dsb-footExpandAll')[0].props['aria-pressed'] === 'true', 'expand-all should report all projects open')
const allExpandedIcon = collectByClass(allOpen, 'dsb-expandAllIcon')[0]
check(allExpandedIcon?.props['data-all-expanded'] === 'true', 'the all-expanded icon should report its state')
check(allExpandedIcon?.children?.[0]?.props?.d === 'M2.5 3.4L6 6.9l3.5-3.5', 'the all-expanded icon should point down')
collectByClass(allOpen, 'dsb-footExpandAll')[0].props.onClick()
const allClosed = renderFooter()
check(expandedCount(allClosed) === 0, 'collapse-all should close every project, got ' + expandedCount(allClosed))
check(collectByClass(allClosed, 'dsb-footExpandAll')[0].props['aria-pressed'] === 'false', 'collapse-all should report every project closed')
const allCollapsedIcon = collectByClass(allClosed, 'dsb-expandAllIcon')[0]
check(allCollapsedIcon?.props['data-all-expanded'] === 'false', 'the all-collapsed icon should report its state')
check(allCollapsedIcon?.children?.[0]?.props?.d === 'M2.5 8.6L6 5.1l3.5 3.5', 'the all-collapsed icon should point up')

/* ---------- live status updates ---------- */

statuses.set('s-done', { running: true, completionUnread: false })
const afterAttentionCleared = renderFooter()
check(chipByTone(afterAttentionCleared, 'attention') === undefined, 'the zero attention chip should be hidden')
check(projectNames(afterAttentionCleared).length === 3, 'projects should stay listed after a status update')
statuses.set('s-done', { running: false, pendingInteraction: approvalRequest, completionUnread: false })

/* ---------- rail and empty install ---------- */

check(footComponent({ ...footProps, wide: false }) === null, 'footer widget should stay out of a narrow rail')

const emptySessions = createStore({ ids: [], byId: {}, phase: 'ready', projectionsBySession: {} })
const emptyWorkspaces = createStore({ items: [], archivedSessionIds: [], pinnedSessionIds: [], state: 'ready', phase: 'ready', error: null })
const emptyRegistrations = []
const emptyCtx = {
  ...ctx,
  sessions: { list: emptySessions },
  workspaces: { list: emptyWorkspaces },
  slots: {
    inject: (_key, callback) => {
      callback()
    },
    register: (options, component) => {
      emptyRegistrations.push({ options, component })
    },
    entriesOfSlot: name =>
      emptyRegistrations
        .filter(entry => entry.options.name === name)
        .map(entry => ({ options: entry.options, registrant: 'verify' })),
  },
}
const emptyPlugin = factory(localRequire)
emptyPlugin.apply(emptyCtx)
check(emptyRegistrations.length === 5, 'empty install should register the same entries, got ' + emptyRegistrations.length)
const emptyTools = emptyPlugin.__test.tools()
check(footComponent({ ...emptyTools, useSessionStatus, wide: true }) === null, 'empty install must hide the footer widget')

/* ---------- panel settings section ---------- */

check(panelRegistration !== undefined, 'a workspaces-panel settings section is required')
check(panelRegistration?.options.label?.() === 'Панель пространств', 'panel settings label mismatch')
const panelProps = { ...panelRegistration.options.inject() }
const settingsProps = panelProps
hookStates.length = 0
const panelElement = panelRegistration.component({ ...panelProps })
const panelText = text(panelElement)
for (const label of ['Панель пространств', 'Свой список вместо штатного', 'Показывать архивные чаты', 'Фильтры', 'Сортировка', 'Плотность строк', 'Компактная', 'Разрешать из виджета', 'Держать развёрнутыми']) {
  check(panelText.includes(label), 'panel settings should render ' + label)
}
check(collectByClass(panelElement, 'pws-switch').length === 10, 'panel settings should offer ten switches, got ' + collectByClass(panelElement, 'pws-switch').length)
check(collectByClass(panelElement, 'pws-seg').length === 3, 'panel settings should offer three segmented controls')
check(collectByClass(panelElement, 'pws-reset').length === 1, 'panel settings should offer a reset action')
const panelByNameItem = collectByClass(panelElement, 'pws-segItem').find(item => String(item.children[0]) === 'По названию')
check(panelByNameItem !== undefined, 'panel settings should offer the name sort mode')
panelByNameItem.props.onClick()
check(panelProps.sort.getSnapshot() === 'name', 'panel sort choice should update the shared sort store')
panelProps.sort.set('state')
const panelFinishedSwitch = collectByClass(panelElement, 'pws-switch').find(button => button.props['aria-label'] === 'Завершены и прочитаны')
const panelFinishedBefore = panelProps.visible.getSnapshot().finished
panelFinishedSwitch.props.onClick()
check(panelProps.visible.getSnapshot().finished !== panelFinishedBefore, 'status switch should toggle visibility')
panelProps.visible.reset()
const compactItem = collectByClass(panelElement, 'pws-segItem').find(item => String(item.children[0]) === 'Компактная')
check(compactItem !== undefined, 'panel settings should offer compact density')
compactItem.props.onClick()
check(panelProps.prefs.getSnapshot().density === 'compact', 'density choice should update preferences')
panelProps.prefs.update({ density: 'normal' })

/* ---------- sticky waiting/unread projects; manual rows stay ---------- */

const accordion = mountFooter()
const expandedStates = element =>
  collectByClass(element, 'dsb-projectChevron').map(node => node.props['aria-expanded'] === 'true')
check(JSON.stringify(expandedStates(accordion)) === JSON.stringify([true, true, false]), 'initial expansion should show waiting and unread projects')
collectByClass(accordion, 'dsb-projectOpen')[1].props.onClick()
const afterSecondOpen = renderFooter()
check(JSON.stringify(expandedStates(afterSecondOpen)) === JSON.stringify([true, true, false]), 'opening an unread project must keep the waiting project expanded')
collectByClass(afterSecondOpen, 'dsb-projectOpen')[2].props.onClick()
const afterThirdOpen = renderFooter()
check(JSON.stringify(expandedStates(afterThirdOpen)) === JSON.stringify([true, true, true]), 'opening a neutral project must keep waiting and unread projects expanded')

collectByClass(afterThirdOpen, 'dsb-projectChevron')[0].props.onClick()
const collapsedWaiting = renderFooter()
check(expandedStates(collapsedWaiting)[0] === false, 'the chevron should still allow a manual collapse')
collectByClass(collapsedWaiting, 'dsb-projectOpen')[1].props.onClick()
const afterManualCollapse = renderFooter()
check(JSON.stringify(expandedStates(afterManualCollapse)) === JSON.stringify([false, true, false]), 'a manually collapsed waiting project should stay collapsed while another opens')
collectByClass(afterManualCollapse, 'dsb-projectOpen')[0].props.onClick()
const reopenedWaiting = renderFooter()
check(JSON.stringify(expandedStates(reopenedWaiting)) === JSON.stringify([true, true, false]), 'clicking its name should reopen the waiting project')

collectByClass(reopenedWaiting, 'dsb-projectChevron')[2].props.onClick()
const manualNeutral = renderFooter()
check(expandedStates(manualNeutral)[2] === true, 'the chevron should manually expand a neutral project')
collectByClass(manualNeutral, 'dsb-projectOpen')[1].props.onClick()
const manualSwitch = renderFooter()
check(JSON.stringify(expandedStates(manualSwitch)) === JSON.stringify([true, true, true]), 'a manually expanded project should survive switching')

settingsProps.prefs.update({ accordion: false })
const multi = mountFooter()
collectByClass(multi, 'dsb-projectOpen')[1].props.onClick()
const multiFirst = renderFooter()
collectByClass(multiFirst, 'dsb-projectOpen')[2].props.onClick()
const multiSecond = renderFooter()
check(expandedStates(multiSecond).filter(Boolean).length === 3, 'with the accordion off, projects opened through their names should stay open')
settingsProps.prefs.update({ accordion: true })

/* ---------- native menu seats ---------- */

const markRegistration = registrations.find(entry => entry.options.name === 'sidebar.session.row.trailing')
const hoverRegistration = registrations.find(entry => entry.options.name === 'sidebar.session.row.hover')
check(markRegistration !== undefined, 'a sidebar.session.row.trailing registration is required')
check(markRegistration?.options.id === 'projects-board-mark', 'row mark id mismatch')
check(hoverRegistration !== undefined, 'a sidebar.session.row.hover registration is required')
check(hoverRegistration?.options.id === 'projects-board-hover', 'row hover id mismatch')

const markProps = { ...markRegistration.options.inject(), useSessionStatus }
statuses.set('s-loose', { running: false, failed: true })
const failedMark = markRegistration.component({ ...markProps, sessionId: 's-loose' })
check(failedMark !== null && String(failedMark.children[0]) === 'ошибка', 'a failed chat should show the error word in its row')
const unreadMark = markRegistration.component({ ...markProps, sessionId: 's-other' })
check(unreadMark !== null && String(unreadMark.children[0]) === 'новое', 'an unread chat should show the unread word')
const runningMark = markRegistration.component({ ...markProps, sessionId: 's-run' })
check(runningMark !== null && String(runningMark.children[0]) === 'работает', 'a running chat should show the running word')
const attentionMark = markRegistration.component({ ...markProps, sessionId: 's-done' })
check(attentionMark !== null && String(attentionMark.children[0]) === 'ждёт', 'a waiting chat should show the waiting word')
const idleMark = markRegistration.component({ ...markProps, sessionId: 's-archived' })
check(idleMark !== null && idleMark.props['data-tone'] === 'idle', 'an idle read chat should keep a small fallback marker')
settingsProps.prefs.update({ menuMarks: false })
check(markRegistration.component({ ...markProps, sessionId: 's-loose' }) === null, 'the state-word switch should hide it')
settingsProps.prefs.update({ menuMarks: true })
statuses.delete('s-loose')

const hoverProps = { ...hoverRegistration.options.inject(), useSessionStatus }
hookStates.length = 0
const hoverElement = hoverRegistration.component({ ...hoverProps, sessionId: 's-done' })
const rowAllowButton = collectByClass(hoverElement, 'dsb-hoverAllow')[0]
check(rowAllowButton !== undefined, 'the row card should offer an allow action for a pending approval')
check(text(hoverElement).includes('Разрешить один раз'), 'the row card should label the allow action')
const answersBefore = approvalAnswers.length
rowAllowButton.props.onClick()
await Promise.resolve()
check(
  approvalAnswers.length === answersBefore + 1 && approvalAnswers[approvalAnswers.length - 1] === 'allowed-once',
  'the row card allow action should answer the approval',
)
hookStates.length = 0
check(hoverRegistration.component({ ...hoverProps, sessionId: 's-other' }) === null, 'a card without pending work or errors should stay empty')
settingsProps.prefs.update({ menuApprovals: false })
hookStates.length = 0
check(
  collectByClass(hoverRegistration.component({ ...hoverProps, sessionId: 's-done' }), 'dsb-hoverAllow').length === 0,
  'the approvals switch should remove the card buttons',
)
settingsProps.prefs.update({ menuApprovals: true })

/* ---------- own workspaces list ---------- */

const browserEntry = registrations.find(entry => entry.options.name === 'sidebar.workspaces')
check(browserEntry !== undefined, 'the own browser occupant should register by default')
check(browserEntry?.options.priority === -1, 'our browser should sit below the shipped occupant priority')
check(panelProps.slotReport.getSnapshot()?.active === true, 'the slot diagnostics should report our list as active')
hookStates.length = 0
const renderBrowser = () => {
  hookIndex = 0
  return browserEntry.component({ ...browserEntry.options.inject(), useSessionStatus, wide: true })
}
const browserElement = renderBrowser()
check(text(browserElement).includes('Пространства'), 'the own browser should render its header')
check(text(browserElement).includes('alpha'), 'the own browser should list workspaces')
check(text(browserElement).includes('Fix the sidebar entry'), 'the own browser should list chats')
check(collectByClass(browserElement, 'dsb-iconBtn').length === 4, 'the own browser should offer search, view, expand-all and add controls')
check(collectByClass(browserElement, 'dsb-chip').length > 0, 'the own browser should offer status filter chips')
const browserChats = collectByClass(browserElement, 'dsb-rowMain')
check(browserChats.length > 0, 'the own browser should render clickable chats')
check(collectByClass(browserElement, 'dsb-fold').length > 0, 'the own browser should offer workspace folding')
const toneGroup = collectByClass(browserElement, 'dsb-group')[0]
check(
  typeof toneGroup?.props['data-tones'] === 'string' && toneGroup.props['data-tones'].includes('attention'),
  'a workspace with a waiting chat should carry that tone',
)
check(collectByClass(browserElement, 'dsb-groupTone').length > 0, 'toned workspaces should render the colour bar')
check(collectByClass(browserElement, 'dsb-pinMark').length > 0, 'a pinned chat should show its pin marker')
const newChatButton = collectByClass(browserElement, 'dsb-newChat')[0]
check(newChatButton !== undefined, 'a workspace should offer a new-chat control')
const openedWorkspacesBefore = opened.workspaces.length
newChatButton.props.onClick({ stopPropagation: () => {}, preventDefault: () => {} })
check(
  opened.workspaces.includes('ws-a') && opened.workspaces.length > openedWorkspacesBefore,
  'the new-chat control should open a blank chat in that workspace',
)
collectByClass(browserElement, 'dsb-wsMore')[0].props.onClick({ clientX: 20, clientY: 20 })
const folderMenu = renderBrowser()
const openFolderItem = collectByClass(folderMenu, 'dsb-menuItem').find(item => String(item.children[0]) === 'Открыть папку')
check(openFolderItem !== undefined, 'the workspace menu should offer opening the folder')
openFolderItem.props.onClick()
await Promise.resolve()
await Promise.resolve()
check(
  workspaceCalls.some(call => call[0] === 'openPath' && call[1] === 'C:\\projects\\alpha' && call[2] === 'open'),
  'opening the folder should call the host open-path action',
)
collectByClass(browserElement, 'dsb-wsMore')[0].props.onClick({ clientX: 20, clientY: 20 })
const menuRender = renderBrowser()
const deleteItem = collectByClass(menuRender, 'dsb-menuItem').find(item => String(item.children[0]) === 'Удалить пространство')
check(deleteItem !== undefined, 'a workspace menu should offer deletion')
deleteItem.props.onClick()
const confirmRender = renderBrowser()
const dangerButton = collectByClass(confirmRender, 'dsb-actDanger')[0]
check(dangerButton !== undefined, 'deleting a workspace should ask for confirmation')
dangerButton.props.onClick()
await Promise.resolve()
await Promise.resolve()
check(
  workspaceCalls.some(call => call[0] === 'delete' && call[1] === 'ws-a'),
  'confirming deletion should call the workspace service',
)
const hoverRow = collectByClass(browserElement, 'dsb-row')[0]
check(typeof hoverRow.props.onMouseEnter === 'function', 'chat rows should support a hover card')
hoverRow.props.onMouseEnter({ clientX: 60, clientY: 90 })
const hoverRender = renderBrowser()
check(collectByClass(hoverRender, 'dsb-card').length === 1, 'hovering a chat should show its card')
const hoverText = text(hoverRender)
check(hoverText.includes('Проект') && hoverText.includes('Статус'), 'the hover card should show the project and the status')
collectByClass(hoverRender, 'dsb-row')[0].props.onMouseLeave()
const groupHeads = collectByClass(browserElement, 'dsb-groupHead')
check(typeof groupHeads[0].props.onDragStart === 'function', 'workspaces should be draggable')
groupHeads[1].props.onDragStart({ dataTransfer: { setData() {} } })
groupHeads[0].props.onDragOver({ preventDefault() {} })
groupHeads[0].props.onDrop({ preventDefault() {} })
check(
  workspaceCalls.some(call => call[0] === 'insertBefore' && call[1] === 'ws-b' && call[2] === 'ws-a'),
  'dropping a workspace should reorder it on the host',
)
const srcOrder = JSON.parse(storage.get('projects-board:order'))
check(srcOrder.workspaces[0] === 'ws-b', 'the manual workspace order should start with the moved workspace')
check(browserEntry.options.inject().sort.getSnapshot() === 'manual', 'dragging should switch sorting to manual')
const dragRows = collectByClass(browserElement, 'dsb-row')
dragRows[0].props.onDragStart({ dataTransfer: { setData() {} } })
dragRows[1].props.onDragOver({ preventDefault() {} })
dragRows[1].props.onDrop({ preventDefault() {} })
const sessionOrder = JSON.parse(storage.get('projects-board:order')).sessions['ws-a']
check(Array.isArray(sessionOrder) && sessionOrder.length > 0, 'chat drag should save a per-workspace manual order')
browserEntry.options.inject().sort.set('state')
check(typeof browserEntry.options.inject().searchSessions === 'function', 'the panel should expose the host content search')
check(collectByClass(browserElement, 'dsb-approval').length > 0, 'the panel should offer the approval banner')
check(text(browserElement).includes('Generated the report'), 'the approval banner should name the waiting chat')
const prefsRef = browserEntry.options.inject().prefs
const unreadRows = collectByClass(browserElement, 'dsb-row').filter(row => row.props['data-tone'] === 'unread')
check(unreadRows.length > 0, 'an unread chat row should carry the unread tone for its bold title')
const panelApprovalAnswers = approvalAnswers.length
collectByClass(browserElement, 'dsb-approvalAllow')[0].props.onClick()
await Promise.resolve()
await Promise.resolve()
check(approvalAnswers.length === panelApprovalAnswers + 1, 'the panel approval banner should answer the request')
const expandAllButton = collectByClass(browserElement, 'dsb-iconBtn')[2]
expandAllButton.props.onClick()
check(prefsRef.getSnapshot().expanded['ws-a'] === true, 'expand-all should expand every workspace')
prefsRef.update({ expanded: {} })
const addButton = collectByClass(browserElement, 'dsb-iconBtn')[3]
addButton.props.onClick()
await Promise.resolve()
await Promise.resolve()
check(created.includes('C:\\projects\\picked'), 'adding a workspace should use the directory picker result')
check(opened.workspaces.includes('ws-new'), 'a created workspace should be opened')
const browserPrefs = browserEntry.options.inject().prefs
collectByClass(browserElement, 'dsb-fold')[0].props.onClick()
check(browserPrefs.getSnapshot().expanded['ws-a'] === false, 'clicking a workspace chevron should collapse it')
if (!text(renderBrowser()).includes('назад')) failures.push('a collapsed workspace should show the last activity date')
browserPrefs.update({ expanded: {} })
const viewButton = collectByClass(browserElement, 'dsb-iconBtn')[1]
viewButton.props.onClick({ clientX: 40, clientY: 30 })
const menuText = text(renderBrowser())
check(menuText.includes('Фильтры'), 'the view menu should show the filter section')
check(menuText.includes('Период'), 'the view menu should show the period section')
check(menuText.includes('Все'), 'the view menu should offer the all-time period')
check(menuText.includes('30 дней'), 'the view menu should offer the thirty-day period')
const openedByGroup = opened.sessions.length
collectByClass(browserElement, 'dsb-groupOpen')[0].props.onClick()
check(opened.sessions.length === openedByGroup + 1, 'clicking a workspace should open its most recent chat')

const markOpen = id => {
  const current = sessions.getSnapshot()
  const byId = {}
  for (const [key, row] of Object.entries(current.byId)) byId[key] = { ...row, retainedBy: {} }
  byId[id] = { ...byId[id], retainedBy: { mainView: 1 } }
  sessions.set({ ...current, byId })
}
browserPrefs.update({ expanded: {} })
markOpen('s-run')
collectByClass(renderBrowser(), 'dsb-groupOpen')[2].props.onClick()
markOpen('s-loose')
check(text(renderBrowser()).includes('Loose session'), 'selecting a collapsed workspace should expand it while active')
markOpen('s-run')
check(!text(renderBrowser()).includes('Loose session'), 'a workspace expanded only by selection should collapse after switching')
browserPrefs.update({ expanded: { loose: true } })
markOpen('s-run')
check(text(renderBrowser()).includes('Loose session'), 'a manually expanded workspace must stay expanded after switching')
browserPrefs.update({ expanded: { loose: false } })
check(!text(renderBrowser()).includes('Loose session'), 'a manually collapsed workspace should stay collapsed')
collectByClass(renderBrowser(), 'dsb-groupOpen')[2].props.onClick()
markOpen('s-loose')
check(text(renderBrowser()).includes('Loose session'), 'clicking a manually collapsed workspace should expand it')
browserPrefs.update({ expanded: {} })
browserPrefs.update({ expanded: { 'ws-b': false } })
const groupsAgain = renderBrowser()
collectByClass(groupsAgain, 'dsb-groupOpen')[0].props.onClick()
check(browserPrefs.getSnapshot().expanded['ws-b'] === false, 'opening one workspace must not collapse another')
browserPrefs.update({ expanded: {} })
const visibility = browserEntry.options.inject().visible
visibility.set({ attention: false, running: false, unread: false, error: false, finished: false })
check(!text(renderBrowser()).includes('alpha'), 'workspaces without chats matching the filters should be hidden')
collectByClass(renderBrowser(), 'dsb-chipAll')[0].props.onClick()
check(visibility.getSnapshot().attention !== false, 'the all-statuses chip should restore every filter')
visibility.reset()
browserPrefs.update({ showArchived: true })
const archivedElement = renderBrowser()
check(text(archivedElement).includes('Archived alpha'), 'archived chats should render inside their own workspace')
const archivedRow = collectByClass(archivedElement, 'dsb-row').find(row => row.props['data-archived'] === 'true')
check(archivedRow !== undefined, 'an archived chat should render its own row')
const openedBeforeArchived = opened.sessions.length
collectByClass(archivedRow, 'dsb-rowMain')[0].props.onClick()
const restorePrompt = renderBrowser()
check(text(restorePrompt).includes('Чат будет возвращён из архива'), 'clicking an archived chat should ask before restoring')
check(opened.sessions.length === openedBeforeArchived, 'an archived chat should not open before confirmation')
collectByClass(restorePrompt, 'dsb-actPrimary')[0].props.onClick()
await Promise.resolve()
await Promise.resolve()
check(
  workspaceCalls.some(call => call[0] === 'unarchive' && call[1] === 's-archived'),
  'confirming the restore should unarchive the chat',
)
check(
  opened.sessions.length === openedBeforeArchived + 1 && opened.sessions[opened.sessions.length - 1] === 's-archived',
  'an archived chat should open after confirming the restore',
)
browserPrefs.update({ showArchived: false })
browserPrefs.update({ timeRange: '1' })
const recentOnly = renderBrowser()
check(text(recentOnly).includes('Fix the sidebar entry'), 'the period filter should keep recent chats')
check(!text(recentOnly).includes('Rebuilt the index'), 'the period filter should hide older chats')
browserPrefs.update({ timeRange: 'all' })
const openedBefore = opened.sessions.length
browserChats[0].props.onClick()
check(opened.sessions.length === openedBefore + 1, 'clicking a chat in the own browser should open it')
hookIndex = 0
let railExpanded = 0
const railElement = browserEntry.component({
  ...browserEntry.options.inject(),
  useSessionStatus,
  wide: false,
  expandSidebar: () => {
    railExpanded += 1
  },
})
check(railElement !== null, 'the own browser should render a control in the rail')
check(collectByClass(railElement, 'dsb-railBtn').length === 1, 'the rail should offer one workspaces control')
collectByClass(railElement, 'dsb-railBtn')[0].props.onClick()
check(railExpanded === 1, 'the rail control should expand the sidebar')
hookStates.length = 0
const settingsWithBrowser = panelRegistration.component({ ...panelProps })
check(text(settingsWithBrowser).includes('Слот заменён нашим списком.'), 'panel settings should show the slot diagnostics line')

const beforeDisable = registrations.length
settingsProps.prefs.update({ ownBrowser: false })
check(panelProps.slotReport.getSnapshot() === null, 'disabling the own browser should clear the slot report')
check(registrations.length === beforeDisable, 'disabling the own browser should not add registrations')
settingsProps.prefs.update({ ownBrowser: true })
check(registrations.length === beforeDisable + 1, 're-enabling the own browser should register the occupant again')

/* ---------- activation resilience ---------- */

const activationErrors = []
const consoleInfo = console.info
const consoleError = console.error
const quiet = () => {
  console.info = () => {}
  console.error = () => {}
}
const loud = () => {
  console.info = consoleInfo
  console.error = consoleError
}
const runActivation = (label, context) => {
  try {
    factory(localRequire).apply(context)
  } catch (error) {
    activationErrors.push(label + ': ' + (error instanceof Error ? error.message : String(error)))
  }
}

quiet()
runActivation('double activation', ctx)

runActivation('missing remote service', {
  ...ctx,
  get() {
    throw new Error('service "remote" is not available')
  },
})

runActivation('throwing remote namespace', {
  ...ctx,
  get(name) {
    if (name !== 'remote') return undefined
    return {
      get session() {
        throw new Error('namespace is not registered')
      },
    }
  },
})

runActivation('duplicate registrations', {
  ...ctx,
  slots: {
    inject: (_key, callback) => {
      callback()
      return () => {}
    },
    register: () => {
      throw new Error('slot already has a registration')
    },
    entriesOfSlot: () => [],
  },
})
loud()

check(
  activationErrors.length === 0,
  'activation must survive HMR reloads, absent services and duplicate registrations: ' + activationErrors.join(' | '),
)

/* ---------- cleanup ---------- */

for (const dispose of effects) {
  if (typeof dispose === 'function') dispose()
}

if (failures.length > 0) {
  console.error('FAIL')
  for (const failure of failures) console.error(' - ' + failure)
  process.exit(1)
}
console.log('PASS: widget-only registration, both native row seats (error mark, card approvals), settings section, status categories and colour mapping (blue permission, yellow running, green unread, red error, grey inactive), error plumbing, inline approval banner with allow-once/reject, unread-finish marker and auto-expand, independent visibility filters, sort choice, expand-all/collapse-all, accordion plus manual rows, collapse-to-strip with state restore, expansion, name-jump, persistence, rail and empty states')
