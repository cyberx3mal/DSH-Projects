# DSH Workspaces — a workspaces panel for DeepSeek Harness

[Русский](README.md) | English

A workspaces panel in the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) left sidebar: workspaces, their chats and live state where the user already works with sessions. The plugin replaces the native workspaces browser with its own while keeping Harness navigation and services.

## How it works

The left menu is filled by the `sidebar.workspaces` slot. The plugin registers its component with priority `-1` while the native browser sits at `0`; the slot engine renders the **lowest** priority, so our list is shown. The native browser stays mounted: its `uiWorkspace` service and navigation keep working, and the settings section is added as a separate `settings.section`.

## Features

### List

- Workspaces with their chats; folding with remembered state, auto-expansion where an action waits or an error happened, temporary expansion on selection.
- Active workspace and active chat highlighted: dark header, bracket rail, brand colour.
- A collapsed workspace shows the last activity date on the right.
- Status colours: waiting (blue), running (yellow), unread (green), error (red); a workspace outline stacks the colours of its chats.
- Workspaces are visually separated by spacing and a thin line.
- Pagination: first 5 chats with "Show more"; expand/collapse all.

### Actions

- Chat menu (⋯ and right click): open, rename, pin/unpin, archive, copy ID.
- Archived chats stay in their workspaces (dimmed), restore after a confirmation and open right away.
- Workspace menu: rename, open folder (the host `openWorkspacePath`), copy path, delete registration (files and chats stay and move to "No project"), copy ID.
- Archived chats paginate five at a time with "Show more"; the counter resets when the workspace collapses.
- Add workspace through the native folder chooser (desktop bridge or `pickDirectory` in the browser).
- New chat in a workspace: the "+" control in its header and a menu item open a blank chat in that workspace (the draft can be reused).
- Approval banner: allow once / reject without opening the chat.
- Drag and drop for workspaces and chats; switches sorting to manual.

### Search and view

- Search by workspace and chat names.
- Search by chat content through the Host search: 250 ms debounce, its own "Found in text" block, the project name on the right of every hit and the full snippet plus project in the tooltip.
- Status filters (chips, menu and settings), time range 1/3/7/14/30 days, show archived.
- Sorting: active first, activity, name, chat count, manual.
- Row density: normal and compact.
- Hover card: project, path, time, status.

### Content search and the composition patch

The base DSH composition keeps the full-text index closed (`session-query-sqlite` with `openAt: never`), so the panel reports "Content search is unavailable: …". The bundle ships its own patch layer in `cordis.patch.yml` that opens the index lazily on the first search (`openAt: first-search`, in-memory index) — the route the base composition comment names as supported.

Note when installing: the change is application-wide, and after every restart the first search re-indexes history and may take a while.

## Install

```text
plugin_manager install_bundle { "target": "<absolute-path-to-this-repo>" }
```

Or **Plugins → Add plugin** with the package directory. A restart is required after install or after editing `cordis.patch.yml`, because the composition is read at startup.

## Settings

The **Workspaces panel** section (`settings.section` with an icon):

| Setting | Values | Default |
|---|---|---|
| Own list instead of the native one | on / off | on |
| Show archived chats | on / off | off |
| Keep waiting workspaces expanded | on / off | on |
| Keep unread workspaces expanded | on / off | on |
| Answer approvals from the panel | on / off | on |
| Row density | normal / compact | normal |
| Sorting | 5 modes | active first |
| Counter unit | projects / chats | projects |
| Visible statuses | 5 switches | all on |
| Reset | — | — |

State lives in the browser: `projects-board:settings`, `projects-board:sort`, `projects-board:visible`, `projects-board:order` (manual order).

## Platform limits

- Sessions cannot be deleted, only archived; deleting a workspace registration does not delete chats.
- There is no workspace archive: deleting the registration leaves its chats in the ungrouped bucket.
- "No project" is a synthetic group for chats whose working directory matches no registered workspace; it has no single path.
- Chat order inside a workspace is browser-local (like the native browser); workspace order is additionally sent to the Host through `insertBefore`.

## Debugging and resilience

Activation is split into phases; the console prints `[projects-board] phase ok: <phase>` or `phase failed: <phase>` with the error object. Phases: `locale`, `projections`, `row-trailing`, `row-hover`, `actions`, `browser`, `settings`, `settings-icon`.

- If the panel disappears and the console says `1 entry did not activate`, read the last `[projects-board]` line: it names the phase.
- One failed phase no longer blocks the rest, and a render crash stays inside the panel as "Panel unavailable" (the slot does not fall back to the native browser).
- Quick recovery without restarting: Settings → Workspaces panel → toggle "Own list instead of the native one" off and on to re-register the occupant.
- Tests cover repeated activation (HMR), a missing `remote` service, a throwing namespace and duplicate registrations: activation must survive all of them.

Before pushing: `npm run check` (syntax) and `npm test` (harness). CI runs both on every push and pull request.

## Development

```bash
node verify.mjs
```

The harness loads `client.js` with a fake Module Loader and a stub React, mounts the plugin against fake Client services, and checks slot registrations, statuses and colours, filters, sorting, expansion, drag and drop, search wiring, menus, archive, settings, density and empty states.

Package layout: `index.js` is the empty Host half, `client.js` the browser half, `cordis.patch.yml` the composition layer (plugin row and the search patch), `locale/*.json` the plugin-manager metadata, `icon.svg` the artwork.
