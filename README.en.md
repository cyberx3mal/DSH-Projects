# DSH Workspaces — a workspaces panel for DeepSeek Harness

[Русский](README.md) | English

A workspaces panel in the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) left sidebar: workspaces, their chats and live state where the user already works with sessions.

The bundle occupies the `sidebar.workspaces` slot (lowest priority, so our list renders instead of the native browser) and adds a **Workspaces panel** section in Harness Settings. The native browser stays mounted underneath, so navigation and services keep working.

## Features

- Workspaces with their chats, folding with remembered state, auto-expansion where an action waits or an error happened.
- Active workspace and active chat highlighted (dark header, bracket rail, brand colour).
- A collapsed workspace shows the last activity date on the right.
- Status colours: waiting (blue), running (yellow), unread (green), error (red); workspace outline stacks the colours of its chats.
- Pagination: first 5 chats with "Show more"; expand/collapse all.
- Chat menu (⋯ and right click): open, rename, pin/unpin, archive, copy ID.
- Archived chats stay in their workspaces, dimmed, and restore after a confirmation.
- Workspace menu: rename, delete registration (files and chats stay), copy ID.
- Add workspace opens the native folder chooser.
- Approval banner: allow once / reject without opening the chat.
- Search by names and by chat content through the Host search (250 ms debounce, its own "Found in text" block).
- Status filters, time range (1/3/7/14/30 days), show archived.
- Sorting: active first, activity, name, chat count, manual.
- Drag and drop for workspaces and chats; browser-local order.
- Row density: normal / compact.
- Hover card: project, path, time, status.

## Install

```text
plugin_manager install_bundle { "target": "<absolute-path-to-this-repo>" }
```

Or **Plugins → Add plugin** with the package directory, then reload the page.

## Development

```bash
node verify.mjs
```

The harness loads `client.js` with a fake Module Loader and a stub React, mounts the plugin against fake Client services, and checks slot registrations, statuses, filters, sorting, expansion, drag and drop, search wiring, menus, archive, settings and empty states.
