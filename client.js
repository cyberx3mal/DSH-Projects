/**
 * Browser half of the projects board.
 *
 * A left-sidebar entry (`sidebar.panellist`) opens the full board page, and an
 * always-visible compact widget in the sidebar foot (`sidebar.footer.action`)
 * lists every project with its chats. Both read the live Client Session and
 * Workspace projections plus the renderer's session-status hook, so a project
 * shows whether it is running, waiting for the user, or finished.
 */
window.__ModuleLoader__.load({
  id: '@local/projects-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Portal helper when the shell exposes react-dom; menus fall back to absolute boxes. */
    let createPortal
    try {
      const reactDom = require('react-dom')
      if (reactDom !== undefined && reactDom !== null && typeof reactDom.createPortal === 'function') createPortal = reactDom.createPortal
    } catch (error) {
      createPortal = undefined
    }

    const NS = 'projectsBoard'
    /** Build marker shown in Settings; keep equal to package.json's version. */
    const PLUGIN_VERSION = '1.44.0'
    const TICK_MS = 30000
    const MINUTE = 60000
    const HOUR = 3600000
    const DAY = 86400000
    const ATTENTION_KINDS = ['approval', 'plan-review', 'question']
    const STATE_TONE = { attention: 'attention', running: 'running', error: 'error', unread: 'unread', finished: 'finished' }
    const SORT_KEY = 'projects-board:sort'
    const COLLAPSE_KEY = 'projects-board:collapsed'
    const VISIBLE_KEY = 'projects-board:visible'
    const PREFS_KEY = 'projects-board:settings'
    const ALL_VISIBLE = { attention: true, running: true, unread: true, error: true, finished: true }
    const COUNT_MODES = ['projects', 'chats']
    const DEFAULT_PREFS = {
      countMode: 'projects',
      autoExpandAttention: true,
      autoExpandUnread: true,
      accordion: true,
      showUnreadBadge: true,
      inlineApprovals: true,
      menuMarks: true,
      menuApprovals: true,
      ownBrowser: true,
      expanded: {},
      showArchived: false,
      timeRange: 'all',
      density: 'normal',
    }
    const SORTS = ['state', 'activity', 'name', 'chats', 'manual']
    /** Time-range filter values in days; `all` shows every chat. */
    const TIME_RANGE_VALUES = ['all', '1', '3', '7', '14', '30']
    /** Locale keys of the time-range options. */
    const TIME_RANGE_LABEL_KEYS = { all: 'periodAll', 1: 'period1', 3: 'period3', 7: 'period7', 14: 'period14', 30: 'period30' }
    const SORT_LABEL_KEYS = { state: 'sortState', activity: 'sortActivity', name: 'sortName', chats: 'sortChats', manual: 'sortManual' }
    /** Browser-local manual order: workspace ids and per-workspace chat ids. */
    const ORDER_KEY = 'projects-board:order'
    const TIP_KEYS = { attention: 'tipAttention', running: 'tipRunning', unread: 'tipUnread', error: 'tipError', finished: 'tipFinished' }
    const TIP_CHAT_KEYS = {
      attention: 'tipAttentionChats',
      running: 'tipRunningChats',
      unread: 'tipUnreadChats',
      error: 'tipErrorChats',
      finished: 'tipFinishedChats',
    }

    const dictionaries = {
      en: {
        panel: 'Projects',
        title: 'Projects board',
        subtitle: 'Live view of every project: chats that are running, chats that wait for you, and chats where the model finished writing.',
        attentionSection: 'Waiting for you',
        runningSection: 'Running now',
        finishedSection: 'Finished',
        attentionCount: 'Need you: {count}',
        runningCount: 'Running: {count}',
        finishedCount: 'Finished: {count}',
        projectsCount: 'Projects: {count}',
        openProject: 'Open project',
        openBadge: 'Open',
        chipAll: 'All',
        chipRunning: 'Running',
        chipAttention: 'Waiting',
        chipUnread: 'Unread',
        chipError: 'Errors',
        chipFinished: 'Read',
        hideStatus: 'Hide {status}',
        showStatus: 'Show {status}',
        showAllStatuses: 'Show all statuses',
        expandAll: 'Expand all projects',
        collapseAll: 'Collapse all projects',
        unreadHint: 'Finished, not read yet',
        tipUnread: 'Unread finished chats: {count}',
        emptyStatuses: 'No chats match the selected statuses.',
        emptyAttention: 'Nothing waits for your answer.',
        emptyRunning: 'Nothing is running right now.',
        emptyFinished: 'Nothing has finished yet.',
        emptyAll: 'No projects yet. Add a workspace and its chats appear here.',
        emptyFilter: 'Nothing in this category yet.',
        loading: 'Reading project data…',
        justNow: 'just now',
        minutesAgo: '{count} min ago',
        hoursAgo: '{count} h ago',
        daysAgo: '{count} d ago',
        stateRunning: 'running',
        stateFinished: 'done',
        stateError: 'error',
        stateOpen: 'open',
        pendingApproval: 'permission',
        pendingPlan: 'plan review',
        pendingQuestion: 'answer',
        expandProject: 'Show chats of {project}',
        collapseProject: 'Hide chats of {project}',
        openNewestChat: 'Open the most recent chat of {project}',
        chatCount: '{count} chats',
        noTitle: 'Untitled chat',
        noProject: 'No project',
        hereBadge: 'you are here',
        collapseWidget: 'Collapse projects',
        expandWidget: 'Expand projects',
        tipAttention: 'Projects waiting for you: {count}',
        tipRunning: 'Running projects: {count}',
        tipFinished: 'Read finished projects: {count}',
        tipAttentionChats: 'Chats waiting for you: {count}',
        tipRunningChats: 'Running chats: {count}',
        tipFinishedChats: 'Read finished chats: {count}',
        tipUnread: 'Projects with unread finishes: {count}',
        tipUnreadChats: 'Unread finished chats: {count}',
        tipError: 'Projects with errors: {count}',
        tipErrorChats: 'Chats with errors: {count}',
        approvalNeededProject: 'Permission needed: {project}',
        approvalNeededGeneric: 'Permission needed',
        approvalAllow: 'Allow once',
        approvalReject: 'Reject',
        approvalMore: '+{count} more',
        approvalFailed: 'Could not answer the approval request.',
        'settings.inlineApprovals': 'Answer approvals from the widget',
        'settings.inlineApprovalsHint': 'Show Allow once / Reject in the strip. “Always allow” stays in the chat.',
        'settings.menu': 'Left sidebar',
        'settings.menuHint': 'What this plugin adds to the native chat rows on the left.',
        'settings.menuMarks': 'Chat states in menu rows',
        'settings.menuMarksHint': 'Show the chat state as a coloured word at the end of the native row: running / waiting / unread / error.',
        'rowRunning': 'running',
        'rowAttention': 'waiting',
        'rowUnread': 'unread',
        'rowError': 'error',
        'rowNoState': 'no state data',
        'settings.menuApprovals': 'Approvals in the row card',
        'settings.menuApprovalsHint': 'Allow once / Reject inside the card that opens when you hover a chat.',
        'settings.ownBrowser': 'Own workspaces list (test)',
        'settings.ownBrowserHint': 'Replaces the native “Workspaces” list with ours. Turn it off if the list disappears or misbehaves; the native list returns.',
        'probeTitle': 'Workspaces',
        'searchPlaceholder': 'Search chats',
        'searchLabel': 'Search',
        'viewLabel': 'View and filters',
        'showArchived': 'Show archived',
        'searchInContent': 'Found in text',
        'searchUnavailable': 'Content search is unavailable: {message}',
        'searchNoHits': 'No matches in chat text',
        'archiveGroup': 'Archive',
        'moreLabel': 'Actions',
        'actOpen': 'Open',
        'actRename': 'Rename',
        'actPin': 'Pin',
        'actUnpin': 'Unpin',
        'actArchive': 'Archive',
        'actRestore': 'Restore',
        'actOpenArchived': 'Restore and open',
        'actDeleteWorkspace': 'Delete workspace',
        'deleteWorkspaceHint': 'The workspace registration is removed. Its files and chats stay and move to the ungrouped bucket.',
        'deleteWorkspaceConfirm': 'Delete',
        'restoreArchivedHint': 'The chat returns from the archive and opens.',
        'actCopyId': 'Copy ID',
        'copied': 'Copied',
        'actionFailed': 'The action failed',
        'renamePlaceholder': 'Name',
        'filterTitle': 'Filters',
        'periodTitle': 'Period',
        'periodAll': 'All',
        'period1': '1 day',
        'period3': '3 days',
        'period7': '7 days',
        'period14': '14 days',
        'period30': '30 days',
        'showMore': 'Show more ({count})',
        'addWorkspace': 'Add workspace',
        'addWorkspacePlaceholder': 'C:\\projects\\my-app',
        'addWorkspaceCreate': 'Add',
        'newChat': 'New chat in this workspace',
        'actOpenFolder': 'Open folder',
        'actCopyPath': 'Copy path',
        'cancel': 'Cancel',
        'panelSettings.nav': 'Workspaces panel',
        'panelSettings.title': 'Workspaces panel',
        'panelSettings.subtitle': 'Our list of workspaces in place of the native one.',
        'panelSettings.look': 'List',
        'panelSettings.own': 'Own list instead of the native one',
        'panelSettings.ownHint': 'The native search, add, pin and drag are replaced by this list while it is on.',
        'panelSettings.archived': 'Show archived chats',
        'panelSettings.archivedHint': 'Adds an Archive group with a restore action.',
        'panelSettings.reset': 'Reset panel settings',
        'panelSettings.density': 'Row density',
        'panelSettings.densityHint': 'Compact rows fit more chats in the same height.',
        'densityNormal': 'Normal',
        'densityCompact': 'Compact',
        'cardProject': 'Project',
        'cardPath': 'Path',
        'cardTime': 'Updated',
        'cardStatus': 'Status',
        'slotActive': 'Our list replaced the native workspaces browser.',
        'slotBlocked': 'Our list is registered, but the slot still shows the native browser (entries: {count}, top priority {priority}, ours at {position}).',
        'slotError': 'Registering our list failed: {message}',
        'menuTool': 'Tool: {tool}',
        sortLabel: 'Sorting',
        sortState: 'Active first',
        sortActivity: 'Last activity',
        sortName: 'Name',
        sortChats: 'Chat count',
        sortManual: 'Manual',
        sortHint: 'Sorting: {mode}. Click to change.',
        'settings.nav': 'Projects',
        'settings.title': 'Projects widget',
        'settings.subtitle': 'How the sidebar projects strip looks and behaves.',
        'settings.local': 'Preferences are stored in this browser.',
        'settings.sort': 'Sorting',
        'settings.sortHint': 'Applied to the widget and remembered; the compact control changes it too.',
        'settings.counts': 'Counter unit',
        'settings.countsHint': 'Count projects or individual chats in the three status counters.',
        'settings.counts.projects': 'Projects',
        'settings.counts.chats': 'Chats',
        'settings.statuses': 'Visible statuses',
        'settings.statusesHint': 'The same visibility toggles as the three counters in the widget.',
        'settings.attention': 'Waiting',
        'settings.running': 'Running',
        'settings.unread': 'Unread finishes',
        'settings.error': 'Errors',
        'settings.finished': 'Finished and read',
        'settings.autoExpandAttention': 'Keep projects waiting for you expanded',
        'settings.autoExpandUnread': 'Keep projects with unread finishes expanded',
        'settings.autoExpandHint': 'Such projects stay expanded even when another project is open, until you collapse them with the chevron or turn this off.',
        'settings.accordion': 'Only active neutral projects',
        'settings.accordionHint': 'Opening a neutral project collapses the other neutral ones; waiting, unread and error projects stay expanded unless collapsed with the chevron.',
        'settings.unreadBadge': 'Unread counter',
        'settings.unreadBadgeHint': 'Show a green unread count on a project. Unread chats keep their green dot and bold title.',
        'settings.reset': 'Reset to defaults',
      },
      ru: {
        panel: 'Проекты',
        title: 'Дашборд проектов',
        subtitle: 'Живой обзор проектов: какие чаты работают, какие ждут вашего решения и где нейросеть уже закончила писать.',
        attentionSection: 'Требуют вас',
        runningSection: 'Работают сейчас',
        finishedSection: 'Нейросеть закончила',
        attentionCount: 'Требуют ответа: {count}',
        runningCount: 'Работают: {count}',
        finishedCount: 'Завершено: {count}',
        projectsCount: 'Проектов: {count}',
        openProject: 'Открыть проект',
        openBadge: 'Открыт',
        chipAll: 'Все',
        chipRunning: 'Работают',
        chipAttention: 'Ждут',
        chipUnread: 'Новые',
        chipError: 'Ошибки',
        chipFinished: 'Прочитанные',
        hideStatus: 'Скрыть: {status}',
        showStatus: 'Показать: {status}',
        showAllStatuses: 'Показать все статусы',
        expandAll: 'Развернуть все проекты',
        collapseAll: 'Свернуть все проекты',
        unreadHint: 'Завершено, но не прочитано',
        tipUnread: 'Непрочитанных завершённых чатов: {count}',
        emptyStatuses: 'Нет чатов с выбранными статусами.',
        emptyAttention: 'Ничего не ждёт вашего ответа.',
        emptyRunning: 'Сейчас ничего не выполняется.',
        emptyFinished: 'Пока нет завершённых ответов.',
        emptyAll: 'Проектов пока нет. Добавьте рабочую папку — её чаты появятся здесь.',
        emptyFilter: 'В этой категории пока пусто.',
        loading: 'Читаю данные о проектах…',
        justNow: 'только что',
        minutesAgo: '{count} мин назад',
        hoursAgo: '{count} ч назад',
        daysAgo: '{count} дн назад',
        stateRunning: 'работает',
        stateFinished: 'готово',
        stateError: 'ошибка',
        stateOpen: 'открыт',
        pendingApproval: 'разрешение',
        pendingPlan: 'план',
        pendingQuestion: 'ответ',
        expandProject: 'Показать чаты проекта {project}',
        collapseProject: 'Скрыть чаты проекта {project}',
        openNewestChat: 'Открыть последнюю активную сессию проекта {project}',
        chatCount: 'Чатов: {count}',
        noTitle: 'Без названия',
        noProject: 'Без проекта',
        hereBadge: 'вы здесь',
        collapseWidget: 'Свернуть проекты',
        expandWidget: 'Развернуть проекты',
        tipAttention: 'Проектов, ждущих вашего ответа: {count}',
        tipRunning: 'Работающих проектов: {count}',
        tipFinished: 'Прочитанных завершённых проектов: {count}',
        tipAttentionChats: 'Чатов, ждущих вашего ответа: {count}',
        tipRunningChats: 'Работающих чатов: {count}',
        tipFinishedChats: 'Прочитанных завершённых чатов: {count}',
        tipUnread: 'Проектов с непрочитанными завершениями: {count}',
        tipUnreadChats: 'Непрочитанных завершённых чатов: {count}',
        tipError: 'Проектов с ошибками: {count}',
        tipErrorChats: 'Чатов с ошибкой: {count}',
        approvalNeededProject: 'Требуется разрешение: {project}',
        approvalNeededGeneric: 'Требуется разрешение',
        approvalAllow: 'Разрешить один раз',
        approvalReject: 'Отклонить',
        approvalMore: 'ещё {count}',
        approvalFailed: 'Не удалось ответить на запрос разрешения.',
        'settings.inlineApprovals': 'Разрешать из виджета',
        'settings.inlineApprovalsHint': 'Показывать «Разрешить один раз» / «Отклонить» в полоске. «Всегда разрешать» остаётся в чате.',
        'settings.menu': 'Левое меню',
        'settings.menuHint': 'Что плагин добавляет в нативные строки чатов слева.',
        'settings.menuMarks': 'Состояние в строках меню',
        'settings.menuMarksHint': 'Показывать состояние чата цветным словом в конце нативной строки: работает / ждёт / новое / ошибка.',
        'rowRunning': 'работает',
        'rowAttention': 'ждёт',
        'rowUnread': 'новое',
        'rowError': 'ошибка',
        'rowNoState': 'нет данных о состоянии',
        'settings.menuApprovals': 'Разрешения в карточке строки',
        'settings.menuApprovalsHint': 'Кнопки «Разрешить один раз» / «Отклонить» в карточке, которая появляется при наведении на чат.',
        'settings.ownBrowser': 'Свой список пространств (тест)',
        'settings.ownBrowserHint': 'Заменяет стандартный список «Рабочие пространства» нашим. Выключите, если список пропал или ведёт себя странно — вернётся стандартный.',
        'probeTitle': 'Пространства',
        'searchPlaceholder': 'Поиск чатов',
        'searchLabel': 'Поиск',
        'viewLabel': 'Вид и фильтры',
        'showArchived': 'Показывать архивные',
        'searchInContent': 'Найдено в тексте',
        'searchUnavailable': 'Поиск по содержимому недоступен: {message}',
        'searchNoHits': 'В тексте чатов ничего не найдено',
        'archiveGroup': 'Архив',
        'moreLabel': 'Действия',
        'actOpen': 'Открыть',
        'actRename': 'Переименовать',
        'actPin': 'Закрепить',
        'actUnpin': 'Открепить',
        'actArchive': 'В архив',
        'actRestore': 'Восстановить',
        'actOpenArchived': 'Восстановить и открыть',
        'actDeleteWorkspace': 'Удалить пространство',
        'deleteWorkspaceHint': 'Регистрация пространства будет удалена. Файлы и чаты сохранятся и попадут в «Без проекта».',
        'deleteWorkspaceConfirm': 'Удалить',
        'restoreArchivedHint': 'Чат будет возвращён из архива и открыт.',
        'actCopyId': 'Копировать ID',
        'copied': 'Скопировано',
        'actionFailed': 'Не удалось выполнить действие',
        'renamePlaceholder': 'Название',
        'filterTitle': 'Фильтры',
        'periodTitle': 'Период',
        'periodAll': 'Все',
        'period1': '1 день',
        'period3': '3 дня',
        'period7': '7 дней',
        'period14': '14 дней',
        'period30': '30 дней',
        'showMore': 'Показать ещё ({count})',
        'addWorkspace': 'Добавить пространство',
        'addWorkspacePlaceholder': 'C:\\projects\\мой-проект',
        'addWorkspaceCreate': 'Добавить',
        'newChat': 'Новый чат в этом пространстве',
        'actOpenFolder': 'Открыть папку',
        'actCopyPath': 'Копировать путь',
        'cancel': 'Отмена',
        'panelSettings.nav': 'Панель пространств',
        'panelSettings.title': 'Панель пространств',
        'panelSettings.subtitle': 'Наш список рабочих пространств вместо штатного.',
        'panelSettings.look': 'Список',
        'panelSettings.own': 'Свой список вместо штатного',
        'panelSettings.ownHint': 'Пока он включён, штатные поиск, добавление, закрепление и перетаскивание заменены нашим списком.',
        'panelSettings.archived': 'Показывать архивные чаты',
        'panelSettings.archivedHint': 'Добавляет группу «Архив» с действием восстановления.',
        'panelSettings.reset': 'Сбросить настройки панели',
        'panelSettings.density': 'Плотность строк',
        'panelSettings.densityHint': 'В компактном режиме в ту же высоту помещается больше чатов.',
        'densityNormal': 'Обычная',
        'densityCompact': 'Компактная',
        'cardProject': 'Проект',
        'cardPath': 'Путь',
        'cardTime': 'Обновлён',
        'cardStatus': 'Статус',
        'slotActive': 'Слот заменён нашим списком.',
        'slotBlocked': 'Наш список зарегистрирован, но слот показывает штатный браузер (записей: {count}, сверху priority {priority}, наш на позиции {position}).',
        'slotError': 'Зарегистрировать наш список не удалось: {message}',
        'menuTool': 'Инструмент: {tool}',
        sortLabel: 'Сортировка',
        sortState: 'Сначала активные',
        sortActivity: 'По активности',
        sortName: 'По названию',
        sortChats: 'По числу чатов',
        sortManual: 'Вручную',
        sortHint: 'Сортировка: {mode}. Нажмите, чтобы сменить.',
        'settings.nav': 'Проекты',
        'settings.title': 'Виджет проектов',
        'settings.subtitle': 'Как выглядит и ведёт себя полоска проектов в боковой панели.',
        'settings.local': 'Настройки хранятся в этом браузере.',
        'settings.sort': 'Сортировка',
        'settings.sortHint': 'Применяется к виджету и запоминается; компактный контрол тоже меняет её.',
        'settings.counts': 'Счётчики',
        'settings.countsHint': 'Считать проекты или отдельные чаты в трёх счётчиках статусов.',
        'settings.counts.projects': 'Проекты',
        'settings.counts.chats': 'Чаты',
        'settings.statuses': 'Видимые статусы',
        'settings.statusesHint': 'Те же переключатели, что и три счётчика в виджете.',
        'settings.attention': 'Ждут',
        'settings.running': 'Работают',
        'settings.unread': 'Непрочитанные завершения',
        'settings.error': 'Ошибки',
        'settings.finished': 'Завершены и прочитаны',
        'settings.autoExpandAttention': 'Держать развёрнутыми проекты, ждущие ответа',
        'settings.autoExpandUnread': 'Держать развёрнутыми проекты с непрочитанными завершениями',
        'settings.autoExpandHint': 'Такие проекты остаются развёрнутыми, даже когда открыт другой проект, пока вы не свернёте их стрелочкой или не выключите эту настройку.',
        'settings.accordion': 'Только активный нейтральный проект',
        'settings.accordionHint': 'Открытие нейтрального проекта сворачивает остальные нейтральные; ждущие, непрочитанные и ошибки остаются развёрнутыми, если не свернуть их стрелочкой.',
        'settings.unreadBadge': 'Счётчик непрочитанных',
        'settings.unreadBadgeHint': 'Показывать зелёный счётчик непрочитанных у проекта. У чатов остаются зелёная точка и жирный заголовок.',
        'settings.reset': 'Сбросить настройки',
      },
    }

    /* ------------------------------------------------------------------ *
     * Reading the Client projections
     * ------------------------------------------------------------------ */

    /**
     * Read a service's snapshot store defensively.
     * @param service - Client service carrying a `list` store, or undefined.
     * @returns the store snapshot, or undefined.
     */
    function readStore(service) {
      const store = service && service.list
      if (!store || typeof store.getSnapshot !== 'function') return undefined
      try {
        return store.getSnapshot()
      } catch (error) {
        console.error('[projects-board] snapshot', error)
        return undefined
      }
    }

    /**
     * Subscribe to a service's snapshot store defensively.
     * @param service - Client service carrying a `list` store, or undefined.
     * @param listener - invalidation callback.
     * @returns an unsubscribe function when subscription succeeded.
     */
    function subscribeStore(service, listener) {
      const store = service && service.list
      if (!store || typeof store.subscribe !== 'function') return undefined
      try {
        const off = store.subscribe(listener)
        return typeof off === 'function' ? off : undefined
      } catch (error) {
        console.error('[projects-board] subscribe', error)
        return undefined
      }
    }

    /**
     * Shorten a project path for display.
     * @param value - absolute directory path.
     * @returns the display path.
     */
    function displayPath(value) {
      if (typeof value !== 'string' || value === '') return ''
      const home = value.replace(/^[A-Za-z]:[\\/]+Users[\\/]+[^\\/]+/i, '~')
      return home.replace(/^\/Users\/[^/]+/, '~')
    }

    /**
     * Last path segment of a project directory.
     * @param value - directory path.
     * @returns the final segment, or the input.
     */
    function lastSegment(value) {
      if (typeof value !== 'string' || value === '') return ''
      const parts = value.split(/[\\/]+/).filter(Boolean)
      return parts.length > 0 ? parts[parts.length - 1] : value
    }

    /**
     * Build the raw per-project chat list from the Session and Workspace projections.
     * @param ctx - Client context carrying the injected services.
     * @param tr - translate function bound to the plugin namespace.
     * @returns raw board data: every visible chat grouped by project, newest first.
     */
    function readBoard(ctx, tr) {
      const sessions = readStore(ctx.sessions)
      const workspaces = readStore(ctx.workspaces)
      const byId = (sessions && sessions.byId) || {}
      const sessionIds = (sessions && sessions.ids) || []
      const archived = new Set((workspaces && workspaces.archivedSessionIds) || [])
      const pinned = new Set((workspaces && workspaces.pinnedSessionIds) || [])
      const claimed = new Set()

      /**
       * Detached chat entry for one Session row.
       * @param row - Client session list row.
       * @returns the entry, or undefined when the row is not a visible ordinary chat.
       */
      const entryOf = row => {
        if (row === undefined) return undefined
        if (row.origin === 'subagent' || row.parentId !== undefined) return undefined
        if (row.blank === true) return undefined
        if (archived.has(row.id)) return undefined
        return {
          sessionId: row.id,
          title: row.displayTitle || row.title || tr('noTitle'),
          updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : 0,
          open: (row.retainedBy && (row.retainedBy.mainView || 0) > 0) || false,
          pinned: pinned.has(row.id),
          cwd: typeof row.cwd === 'string' ? row.cwd : undefined,
          listRunning: row.running === true,
          listFailed:
            row.failed === true ||
            row.state === 'error' ||
            row.state === 'failed' ||
            row.phase === 'error' ||
            (row.error !== undefined && row.error !== null && row.error !== false),
        }
      }

      const newest = (left, right) => right.updatedAt - left.updatedAt
      /**
       * Minimal archived entry rendered inside its own workspace group.
       * @param row - Client session list row.
       * @returns the entry, or undefined when the row is not a visible chat.
       */
      const archivedEntryOf = row => {
        if (row === undefined) return undefined
        if (row.origin === 'subagent' || row.parentId !== undefined) return undefined
        if (row.blank === true) return undefined
        return {
          sessionId: row.id,
          title: row.displayTitle || row.title || tr('noTitle'),
          updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : 0,
          pinned: pinned.has(row.id),
          cwd: typeof row.cwd === 'string' ? row.cwd : undefined,
        }
      }
      const projects = []
      for (const workspace of (workspaces && workspaces.items) || []) {
        const project = {
          key: String(workspace.workspaceId),
          workspaceId: workspace.workspaceId,
          title: workspace.title || lastSegment(workspace.path) || tr('noProject'),
          path: displayPath(workspace.path),
          fullPath: typeof workspace.path === 'string' ? workspace.path : '',
          sessions: [],
          archivedSessions: [],
        }
        for (const id of workspace.sessionIds || []) {
          claimed.add(id)
          const row = byId[id]
          if (row === undefined) continue
          if (archived.has(id)) {
            const archivedEntry = archivedEntryOf(row)
            if (archivedEntry !== undefined) project.archivedSessions.push(archivedEntry)
            continue
          }
          const entry = entryOf(row)
          if (entry !== undefined) project.sessions.push(entry)
        }
        project.sessions.sort(newest)
        project.archivedSessions.sort(newest)
        if (project.sessions.length > 0 || project.archivedSessions.length > 0) projects.push(project)
      }

      const loose = { key: 'loose', workspaceId: null, title: tr('noProject'), path: '', fullPath: '', sessions: [], archivedSessions: [] }
      for (const id of sessionIds) {
        if (claimed.has(id)) continue
        const row = byId[id]
        if (row === undefined) continue
        if (archived.has(id)) {
          const archivedEntry = archivedEntryOf(row)
          if (archivedEntry !== undefined) loose.archivedSessions.push(archivedEntry)
          continue
        }
        const entry = entryOf(row)
        if (entry !== undefined) loose.sessions.push(entry)
      }
      loose.sessions.sort(newest)
      loose.archivedSessions.sort(newest)
      if (loose.sessions.length > 0 || loose.archivedSessions.length > 0) projects.push(loose)

      return {
        projects,
        projectCount: projects.length,
        ready: Boolean(sessions) && Boolean(workspaces),
      }
    }

    /**
     * Classify one chat with the renderer's live session status.
     * @param entry - raw chat entry.
     * @param statuses - session status map keyed by Session id, or undefined.
     * @param tr - translate function.
     * @returns the chat entry carrying its state and state label.
     */
    function classify(entry, statuses, tr) {
      const status = statuses && typeof statuses.get === 'function' ? statuses.get(entry.sessionId) : undefined
      const pendingInteraction = status && status.pendingInteraction
      const kind = pendingInteraction ? pendingInteraction.kind : undefined
      const pending = ATTENTION_KINDS.includes(kind) ? kind : undefined
      const running = (status && status.running) === true || ((status === undefined || status.running === undefined) && entry.listRunning)
      const failed =
        entry.listFailed === true ||
        Boolean(
          status &&
            (status.failed === true ||
              status.state === 'error' ||
              status.state === 'failed' ||
              status.phase === 'error' ||
              (status.error !== undefined && status.error !== null && status.error !== false)),
        )
      const unread = (status && status.completionUnread) === true
      const state = pending !== undefined ? 'attention' : running ? 'running' : 'finished'
      const tone = pending !== undefined ? 'attention' : failed ? 'error' : unread ? 'unread' : running ? 'running' : 'finished'
      const label =
        pending !== undefined
          ? tr(pending === 'approval' ? 'pendingApproval' : pending === 'plan-review' ? 'pendingPlan' : 'pendingQuestion')
          : failed
            ? tr('stateError')
            : running
              ? tr('stateRunning')
              : tr('stateFinished')
      return { ...entry, state, tone, pending, pendingInteraction, running, unread, failed, label }
    }

    /**
     * Derive the board view: per-project chat groups, filter groups, counts.
     * @param raw - raw board data.
     * @param statuses - session status map, or undefined.
     * @param tr - translate function.
     * @param sortMode - project ordering: `state`, `activity`, `name`, or `chats`.
     * @returns the derived view.
     */
    function deriveBoard(raw, statuses, tr, sortMode, visible = ALL_VISIBLE, showArchived = false) {
      const stateRank = { attention: 0, running: 1, finished: 2 }
      const compareSessions = (left, right) => {
        if (left.pinned !== right.pinned) return left.pinned === true ? -1 : 1
        if (sortMode === 'name') return left.title.localeCompare(right.title, undefined, { numeric: true, sensitivity: 'base' })
        if (sortMode === 'activity') return right.updatedAt - left.updatedAt
        if (left.state !== right.state) return stateRank[left.state] - stateRank[right.state]
        if (left.state === 'finished') {
          const leftRank = left.failed ? 0 : left.unread ? 1 : 2
          const rightRank = right.failed ? 0 : right.unread ? 1 : 2
          if (leftRank !== rightRank) return leftRank - rightRank
        }
        return right.updatedAt - left.updatedAt
      }
      const projects = raw.projects.map(project => {
        const allSessions = project.sessions.map(entry => classify(entry, statuses, tr))
        allSessions.sort(compareSessions)
        const sessions = allSessions.filter(entry => visible[entry.tone] !== false)
        const attention = sessions.filter(entry => entry.tone === 'attention')
        const running = sessions.filter(entry => entry.tone === 'running')
        const failed = sessions.filter(entry => entry.tone === 'error')
        const unread = sessions.filter(entry => entry.tone === 'unread')
        const finished = sessions.filter(entry => entry.tone === 'finished')
        const rank = attention.length > 0 ? 0 : running.length > 0 ? 1 : failed.length > 0 ? 2 : unread.length > 0 ? 3 : 4
        const latestAt = sessions.reduce((latest, entry) => Math.max(latest, entry.updatedAt), 0)
        const byRecency = (left, right) => right.updatedAt - left.updatedAt
        const newest =
          attention.slice().sort(byRecency)[0] ??
          running.slice().sort(byRecency)[0] ??
          failed.slice().sort(byRecency)[0] ??
          unread.slice().sort(byRecency)[0] ??
          finished.slice().sort(byRecency)[0]
        return { ...project, sessions, allSessions, attention, running, finished, failed, unread, rank, latestAt, newest }
      })
      const visibleProjects = projects.filter(
        project => project.sessions.length > 0 || (showArchived === true && (project.archivedSessions || []).length > 0),
      )
      let currentKey
      for (const project of visibleProjects) {
        if (currentKey !== undefined) break
        if (project.sessions.some(entry => entry.open)) currentKey = project.key
      }
      for (const project of visibleProjects) project.active = project.key === currentKey
      const compareProjects = (left, right) => {
        if (sortMode === 'name') return left.title.localeCompare(right.title, undefined, { numeric: true, sensitivity: 'base' })
        if (sortMode === 'activity') return right.latestAt - left.latestAt
        if (sortMode === 'chats') {
          const delta = right.sessions.length - left.sessions.length
          return delta !== 0 ? delta : left.rank !== right.rank ? left.rank - right.rank : right.latestAt - left.latestAt
        }
        return left.rank !== right.rank ? left.rank - right.rank : right.latestAt - left.latestAt
      }
      visibleProjects.sort(compareProjects)
      const attentionProjects = visibleProjects.filter(project => project.attention.length > 0)
      const runningProjects = visibleProjects.filter(project => project.running.length > 0)
      const unreadProjects = visibleProjects.filter(project => project.unread.length > 0)
      const failedProjects = visibleProjects.filter(project => project.failed.length > 0)
      const finishedProjects = visibleProjects.filter(project => project.finished.length > 0)
      const sum = (list, field) => list.reduce((total, project) => total + project[field].length, 0)
      const unreadCount = sum(unreadProjects, 'unread')
      const failedCount = sum(failedProjects, 'failed')
      const totalAttentionProjects = projects.filter(project => project.allSessions.some(entry => entry.tone === 'attention'))
      const totalRunningProjects = projects.filter(project => project.allSessions.some(entry => entry.tone === 'running'))
      const totalUnreadProjects = projects.filter(project => project.allSessions.some(entry => entry.tone === 'unread'))
      const totalErrorProjects = projects.filter(project => project.allSessions.some(entry => entry.tone === 'error'))
      const totalFinishedProjects = projects.filter(project => project.allSessions.some(entry => entry.tone === 'finished'))
      const totalChats = { attention: 0, running: 0, unread: 0, error: 0, finished: 0 }
      for (const project of projects) {
        for (const entry of project.allSessions) totalChats[entry.tone] += 1
      }
      return {
        projects: visibleProjects,
        attentionProjects,
        runningProjects,
        unreadProjects,
        failedProjects,
        finishedProjects,
        attentionCount: sum(attentionProjects, 'attention'),
        runningCount: sum(runningProjects, 'running'),
        finishedCount: sum(finishedProjects, 'finished'),
        unreadCount,
        failedCount,
        totals: {
          attention: totalAttentionProjects.length,
          running: totalRunningProjects.length,
          unread: totalUnreadProjects.length,
          error: totalErrorProjects.length,
          finished: totalFinishedProjects.length,
          projects: projects.length,
          chats: totalChats,
        },
        projectCount: visibleProjects.length,
        totalProjectCount: projects.length,
        activeProjectKey: currentKey,
        ready: raw.ready,
      }
    }

    /* ------------------------------------------------------------------ *
     * Board store
     * ------------------------------------------------------------------ */

    /**
     * Build the store that snapshots both Client projections on change.
     * @param ctx - Client context carrying the injected services.
     * @param tr - translate function bound to the plugin namespace.
     * @returns the store with `getSnapshot`, `subscribe`, `refresh` and `dispose`.
     */
    function createBoardStore(ctx, tr) {
      let cache = null
      let dirty = true
      const listeners = new Set()
      const detachers = []

      const emit = () => {
        dirty = true
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch (error) {
            console.error('[projects-board] listener', error)
          }
        }
      }

      const attach = () => {
        for (const service of [ctx.sessions, ctx.workspaces]) {
          const off = subscribeStore(service, emit)
          if (off !== undefined) detachers.push(off)
        }
      }

      return {
        get live() {
          return detachers.length > 0
        },
        getSnapshot() {
          if (cache === null || dirty) {
            cache = readBoard(ctx, tr)
            dirty = false
          }
          return cache
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        refresh() {
          emit()
        },
        attach,
        dispose() {
          for (const off of detachers.splice(0)) {
            try {
              off()
            } catch (error) {
              console.error('[projects-board] detach', error)
            }
          }
          listeners.clear()
        },
      }
    }

    /* ------------------------------------------------------------------ *
     * Sort preference
     * ------------------------------------------------------------------ */

    /**
     * Read the saved project ordering for this browser.
     * @returns one of SORTS, defaulting to `state`.
     */
    function readSortPreference() {
      try {
        if (typeof localStorage === 'undefined') return 'state'
        const stored = localStorage.getItem(SORT_KEY)
        return SORTS.includes(stored) ? stored : 'state'
      } catch (error) {
        console.error('[projects-board] read sort', error)
        return 'state'
      }
    }

    /**
     * Persist the project ordering for this browser.
     * @param value - one of SORTS.
     * @returns nothing.
     */
    function writeSortPreference(value) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(SORT_KEY, value)
      } catch (error) {
        console.error('[projects-board] save sort', error)
      }
    }

    /**
     * Read the saved collapsed state of the sidebar widget.
     * @returns true when the widget was left collapsed.
     */
    function readCollapsedPreference() {
      try {
        if (typeof localStorage === 'undefined') return false
        return localStorage.getItem(COLLAPSE_KEY) === '1'
      } catch (error) {
        console.error('[projects-board] read collapsed', error)
        return false
      }
    }

    /**
     * Persist the collapsed state of the sidebar widget.
     * @param value - whether the widget is collapsed.
     * @returns nothing.
     */
    function writeCollapsedPreference(value) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0')
      } catch (error) {
        console.error('[projects-board] save collapsed', error)
      }
    }

    /**
     * Read the saved status visibility for this browser.
     * @returns an object with one boolean per chat state.
     */
    function readVisiblePreference() {
      try {
        if (typeof localStorage === 'undefined') return { ...ALL_VISIBLE }
        const stored = localStorage.getItem(VISIBLE_KEY)
        if (stored === null) return { ...ALL_VISIBLE }
        const parsed = JSON.parse(stored)
        if (!parsed || typeof parsed !== 'object') return { ...ALL_VISIBLE }
        return {
          attention: parsed.attention !== false,
          running: parsed.running !== false,
          unread: parsed.unread !== false,
          error: parsed.error !== false,
          finished: parsed.finished !== false,
        }
      } catch (error) {
        console.error('[projects-board] read visible', error)
        return { ...ALL_VISIBLE }
      }
    }

    /**
     * Persist the status visibility for this browser.
     * @param value - object with one boolean per chat state.
     * @returns nothing.
     */
    function writeVisiblePreference(value) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(VISIBLE_KEY, JSON.stringify(value))
      } catch (error) {
        console.error('[projects-board] save visible', error)
      }
    }

    /**
     * Coerce one stored preferences object into the current shape.
     * @param raw - parsed stored value, or null.
     * @returns the preferences.
     */
    function normalizePrefs(raw) {
      const out = { ...DEFAULT_PREFS }
      if (raw === null || typeof raw !== 'object') return out
      if (COUNT_MODES.includes(raw.countMode)) out.countMode = raw.countMode
      for (const key of [
        'autoExpandAttention',
        'autoExpandUnread',
        'accordion',
        'showUnreadBadge',
        'inlineApprovals',
        'menuMarks',
        'menuApprovals',
        'ownBrowser',
        'showArchived',
      ]) {
        if (typeof raw[key] === 'boolean') out[key] = raw[key]
      }
      if (raw.expanded !== undefined && raw.expanded !== null && typeof raw.expanded === 'object' && !Array.isArray(raw.expanded)) {
        const expanded = {}
        for (const [key, value] of Object.entries(raw.expanded)) {
          if (typeof value === 'boolean') expanded[key] = value
        }
        out.expanded = expanded
      }
      if (Array.isArray(raw.folded)) {
        for (const key of raw.folded) {
          if (typeof key === 'string') out.expanded[key] = false
        }
      }
      if (TIME_RANGE_VALUES.includes(raw.timeRange)) out.timeRange = raw.timeRange
      if (raw.density === 'compact' || raw.density === 'normal') out.density = raw.density
      return out
    }

    /**
     * Read the saved widget preferences.
     * @returns the preferences.
     */
    function readPrefsPreference() {
      try {
        if (typeof localStorage === 'undefined') return { ...DEFAULT_PREFS }
        const stored = localStorage.getItem(PREFS_KEY)
        return stored === null ? { ...DEFAULT_PREFS } : normalizePrefs(JSON.parse(stored))
      } catch (error) {
        console.error('[projects-board] read preferences', error)
        return { ...DEFAULT_PREFS }
      }
    }

    /**
     * Persist the widget preferences.
     * @param value - the preferences.
     * @returns nothing.
     */
    function writePrefsPreference(value) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(PREFS_KEY, JSON.stringify(value))
      } catch (error) {
        console.error('[projects-board] save preferences', error)
      }
    }

    /**
     * Build the store shared by the board page and the footer widget.
     * @returns the store with `getSnapshot`, `subscribe`, `set` and `cycle`.
     */
    function createSortStore() {
      let value = readSortPreference()
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch (error) {
            console.error('[projects-board] sort listener', error)
          }
        }
      }
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        set(next) {
          if (!SORTS.includes(next) || next === value) return
          value = next
          writeSortPreference(next)
          publish()
        },
        cycle() {
          const index = SORTS.indexOf(value)
          this.set(SORTS[(index + 1) % SORTS.length])
        },
      }
    }

    /**
     * Shared collapsed state: the widget and the settings page read one value.
     * @returns the store with `getSnapshot`, `subscribe`, `set` and `toggle`.
     */
    function createCollapsedStore() {
      let value = readCollapsedPreference()
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) listener()
      }
      const set = next => {
        const nextValue = next === true
        if (nextValue === value) return
        value = nextValue
        writeCollapsedPreference(value)
        publish()
      }
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        set,
        toggle: () => set(!value),
      }
    }

    /**
     * Shared status visibility: the widget and the settings page read one value.
     * @returns the store with `getSnapshot`, `subscribe`, `set`, `toggle` and `reset`.
     */
    function createVisibleStore() {
      let value = readVisiblePreference()
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) listener()
      }
      const set = next => {
        const nextValue = {
          attention: next.attention !== false,
          running: next.running !== false,
          unread: next.unread !== false,
          error: next.error !== false,
          finished: next.finished !== false,
        }
        value = nextValue
        writeVisiblePreference(nextValue)
        publish()
      }
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        set,
        toggle(tone) {
          set({ ...value, [tone]: !value[tone] })
        },
        reset() {
          set({ ...ALL_VISIBLE })
        },
      }
    }

    /**
     * Shared widget preferences for the settings page and the footer.
     * @returns the store with `getSnapshot`, `subscribe`, `update` and `reset`.
     */
    function createPrefsStore() {
      let value = readPrefsPreference()
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) listener()
      }
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        update(patch) {
          value = normalizePrefs({ ...value, ...patch })
          writePrefsPreference(value)
          publish()
        },
        reset() {
          value = { ...DEFAULT_PREFS }
          writePrefsPreference(value)
          publish()
        },
      }
    }


    /** Stable null-report fallback for the Settings diagnostics line. */
    const REPORT_FALLBACK = {
      getSnapshot: () => null,
      subscribe: () => () => {},
    }

    /**
     * Tiny observable store for the workspaces-slot diagnostics shown in Settings.
     * @returns the store with `getSnapshot`, `subscribe` and `publish`.
     */
    function createReportStore() {
      let value = null
      const listeners = new Set()
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        publish(next) {
          value = next
          for (const listener of [...listeners]) listener()
        },
      }
    }

    /**
     * Subscribe to a store snapshot.
     * @param store - store with `subscribe` and `getSnapshot`.
     * @returns the current snapshot.
     */
    function useSnapshot(store) {
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
      }
      const [value, setValue] = React.useState(store.getSnapshot)
      React.useEffect(() => store.subscribe(() => setValue(store.getSnapshot())), [store])
      return value
    }

    /**
     * Read the renderer's standard session-status hook when the slot provides it.
     * @param props - slot props.
     * @returns the status map keyed by Session id, or undefined.
     */
    function useStatuses(props) {
      const hook = props.useSessionStatus
      if (typeof hook !== 'function') return undefined
      return hook(state => state)
    }

    /**
     * Format an update timestamp as a relative label.
     * @param value - epoch milliseconds.
     * @param tr - translate function.
     * @param now - current epoch milliseconds.
     * @returns the relative label, or an empty string.
     */
    function relativeTime(value, tr, now) {
      if (!value) return ''
      const delta = Math.max(0, now - value)
      if (delta < MINUTE) return tr('justNow')
      if (delta < HOUR) return tr('minutesAgo', { count: Math.floor(delta / MINUTE) })
      if (delta < DAY) return tr('hoursAgo', { count: Math.floor(delta / HOUR) })
      return tr('daysAgo', { count: Math.floor(delta / DAY) })
    }

    /**
     * Keep the relative labels fresh while a surface is mounted.
     * @returns the current epoch milliseconds.
     */
    function useNow() {
      const [now, setNow] = React.useState(() => Date.now())
      React.useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), TICK_MS)
        return () => clearInterval(timer)
      }, [])
      return now
    }

    /**
     * One chat row: state dot, title, state label, open badge.
     * @param props - row props.
     * @returns the row element.
     */
    function ChatRow(props) {
      const { entry, tr, now, onOpen, compact } = props
      const unread = entry.unread === true
      const failed = entry.failed === true
      const tone = entry.tone || (unread ? 'unread' : entry.state)
      const trailing = failed
        ? entry.label
        : entry.state === 'finished'
          ? relativeTime(entry.updatedAt, tr, now)
          : entry.label
      return h(
        'button',
        {
          type: 'button',
          className: compact ? 'dsb-chat dsb-chatCompact' : 'dsb-chat',
          title: failed ? entry.title + ' — ' + tr('stateError') : unread ? entry.title + ' — ' + tr('unreadHint') : entry.title,
          'data-active': entry.open ? 'true' : 'false',
          'data-unread': unread ? 'true' : 'false',
          'data-error': failed ? 'true' : 'false',
          onClick: () => onOpen(entry.sessionId),
        },
        h('span', { className: 'dsb-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
        h('span', { className: 'dsb-chatTitle' }, entry.title),
        entry.open ? h('span', { className: 'dsb-open' }, tr('openBadge')) : null,
        h('span', { className: 'dsb-chatState', 'data-tone': tone }, trailing),
      )
    }

    /* ------------------------------------------------------------------ *
     * Native left-menu seats (Session rows of the built-in browser)
     * ------------------------------------------------------------------ */

    /** Stable preferences fallback so the row seats never depend on a missing store. */
    const PREFS_FALLBACK = {
      getSnapshot: () => DEFAULT_PREFS,
      subscribe: () => () => {},
    }

    /**
     * Whether one live renderer status reports a failed turn.
     * @param status - renderer session status, or undefined.
     * @returns true when the chat failed.
     */
    function isFailedStatus(status) {
      if (status === undefined || status === null) return false
      return (
        status.failed === true ||
        status.state === 'error' ||
        status.state === 'failed' ||
        status.phase === 'error' ||
        (status.error !== undefined && status.error !== null && status.error !== false)
      )
    }

    /**
     * Narrow status lookup for one native chat row.
     * @param props - slot props carrying the renderer's status hook.
     * @param sessionId - the row's Session id.
     * @returns that Session's live status, or undefined.
     */
    function useRowStatus(props, sessionId) {
      const hook = props.useSessionStatus
      if (typeof hook !== 'function') return undefined
      return hook(state => (state !== undefined && state !== null && typeof state.get === 'function' ? state.get(sessionId) : undefined))
    }

    /** Localized attention label for a pending interaction kind. */
    const PENDING_LABEL_KEYS = {
      approval: 'pendingApproval',
      'plan-review': 'pendingPlan',
      question: 'pendingQuestion',
    }

    /** Inline style per row-state tone: one small word at the row end. */
    const ROW_STATE_STYLES = {
      attention: {
        display: 'inline-block',
        flex: 'none',
        whiteSpace: 'nowrap',
        fontSize: 10,
        lineHeight: '14px',
        color: 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary))',
      },
      running: {
        display: 'inline-block',
        flex: 'none',
        whiteSpace: 'nowrap',
        fontSize: 10,
        lineHeight: '14px',
        color: 'var(--dsw-alias-state-warn-primary)',
      },
      unread: {
        display: 'inline-block',
        flex: 'none',
        whiteSpace: 'nowrap',
        fontSize: 10,
        lineHeight: '14px',
        color: 'var(--dsw-alias-state-success-primary)',
      },
      error: {
        display: 'inline-block',
        flex: 'none',
        whiteSpace: 'nowrap',
        fontSize: 10,
        lineHeight: '14px',
        color: 'var(--dsw-alias-state-error-primary)',
      },
    }

    /** Fallback marker: the seat mounted, but no live status reached it. */
    const ROW_IDLE_STYLE = {
      display: 'inline-block',
      flex: 'none',
      width: 4,
      height: 4,
      borderRadius: 999,
      background: 'var(--dsw-alias-label-tertiary)',
    }

    /**
     * Coloured state word in the trailing cell of one native chat row.
     * @param props - slot props (`sessionId`) plus the registration's inject.
     * @returns the word, a fallback dot, or null when switched off.
     */
    function SessionRowMark(props) {
      const prefs = useSnapshot(props.prefs ?? PREFS_FALLBACK)
      const status = useRowStatus(props, props.sessionId)
      if (prefs.menuMarks === false) return null
      const pending =
        status !== undefined &&
        status !== null &&
        status.pendingInteraction !== undefined &&
        status.pendingInteraction !== null &&
        ATTENTION_KINDS.includes(status.pendingInteraction.kind)
      const tone = pending
        ? 'attention'
        : isFailedStatus(status)
          ? 'error'
          : status !== undefined && status !== null && status.completionUnread === true
            ? 'unread'
            : status !== undefined && status !== null && status.running === true
              ? 'running'
              : undefined
      if (tone === undefined) {
        const noState = props.tr('rowNoState')
        return h('span', { className: 'dsb-rowState', 'data-tone': 'idle', title: noState, 'aria-label': noState, style: ROW_IDLE_STYLE })
      }
      const label = props.tr(
        tone === 'attention' ? 'rowAttention' : tone === 'error' ? 'rowError' : tone === 'unread' ? 'rowUnread' : 'rowRunning',
      )
      return h('span', { className: 'dsb-rowState', 'data-tone': tone, title: label, style: ROW_STATE_STYLES[tone] }, label)
    }

    /** Styles of the hover-card seat: mounted only while one card is open. */
    const ROW_CSS = `
.dsb-hover{display:flex;flex-direction:column;gap:5px;margin-top:6px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l2);}
.dsb-hoverState{display:flex;align-items:center;flex-wrap:wrap;gap:5px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;}
.dsb-hoverDot{display:inline-block;flex:none;width:6px;height:6px;border-radius:999px;background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));}
.dsb-hoverDot[data-tone='error']{background:var(--dsw-alias-state-error-primary);}
.dsb-hoverTool{color:var(--dsw-alias-label-tertiary);}
.dsb-hoverActions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}
.dsb-hoverAllow,.dsb-hoverReject{border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;line-height:16px;padding:2px 7px;cursor:pointer;}
.dsb-hoverAllow{color:var(--dsw-alias-state-success-primary);}
.dsb-hoverReject{color:var(--dsw-alias-state-error-primary);}
@media (hover:hover){.dsb-hoverAllow:hover,.dsb-hoverReject:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-hoverAllow:focus-visible,.dsb-hoverReject:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-hoverAllow:disabled,.dsb-hoverReject:disabled{opacity:.5;cursor:default;}
.dsb-hoverError{color:var(--dsw-alias-state-error-primary);font-size:10.5px;line-height:14px;}
`

    /**
     * State line and approval buttons inside the native row's hover card.
     * @param props - slot props (`sessionId`) plus the registration's inject.
     * @returns the card block, or null when the chat needs nothing.
     */
    function SessionRowHover(props) {
      const prefs = useSnapshot(props.prefs ?? PREFS_FALLBACK)
      const status = useRowStatus(props, props.sessionId)
      const [answering, setAnswering] = React.useState(false)
      const [failure, setFailure] = React.useState('')

      const interaction = status === undefined || status === null ? undefined : status.pendingInteraction
      const kind =
        interaction !== undefined && interaction !== null && ATTENTION_KINDS.includes(interaction.kind)
          ? interaction.kind
          : undefined
      const failed = isFailedStatus(status)
      if (kind === undefined && !failed) return null

      const answerable =
        prefs.menuApprovals !== false &&
        interaction !== undefined &&
        interaction !== null &&
        interaction.kind === 'approval' &&
        interaction.answerable !== false &&
        typeof interaction.answer === 'function'
      const tool = interaction !== undefined && interaction !== null && typeof interaction.toolName === 'string' ? interaction.toolName : ''
      const answer = async outcome => {
        if (interaction === undefined || interaction === null || typeof interaction.answer !== 'function') return
        setAnswering(true)
        setFailure('')
        try {
          await interaction.answer(outcome)
        } catch (error) {
          console.error('[projects-board] row approval', error)
          setFailure(props.tr('approvalFailed'))
        } finally {
          setAnswering(false)
        }
      }

      return h(
        'div',
        { className: 'dsb-hover' },
        h('style', { 'data-projects-board-row': '' }, ROW_CSS),
        h(
          'span',
          { className: 'dsb-hoverState' },
          h('span', { className: 'dsb-hoverDot', 'data-tone': failed ? 'error' : 'attention', 'aria-hidden': 'true' }),
          kind === undefined ? props.tr('stateError') : props.tr(PENDING_LABEL_KEYS[kind]),
          tool === '' ? null : h('span', { className: 'dsb-hoverTool' }, props.tr('menuTool', { tool })),
        ),
        answerable
          ? h(
              'span',
              { className: 'dsb-hoverActions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-hoverAllow',
                  disabled: answering,
                  onClick: () => answer('allowed-once'),
                },
                props.tr('approvalAllow'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-hoverReject',
                  disabled: answering,
                  onClick: () => answer('rejected'),
                },
                props.tr('approvalReject'),
              ),
            )
          : null,
        failure === '' ? null : h('span', { className: 'dsb-hoverError' }, failure),
      )
    }

    /** Magnifier glyph of the panel header. */
    function SearchGlyph() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { cx: 6.2, cy: 6.2, r: 4.2, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M9.4 9.4L12.4 12.4', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      )
    }

    /** Sliders glyph of the view-and-filters control. */
    function SlidersGlyph() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M2 4.2h10M2 9.8h10', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
        h('circle', { cx: 5, cy: 4.2, r: 1.7, fill: 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('circle', { cx: 9.2, cy: 9.8, r: 1.7, fill: 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', strokeWidth: 1.2 }),
      )
    }

    /** Pin glyph of a pinned chat row. */
    function PinGlyph() {
      return h(
        'svg',
        { width: 10, height: 10, viewBox: '0 0 10 10', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M3.4 1.6h3.2l-.5 2.2 1.5 1.5v.7H2.4v-.7L3.9 3.8z',
          stroke: 'currentColor',
          strokeWidth: 1,
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M5 6v2.4', stroke: 'currentColor', strokeWidth: 1, strokeLinecap: 'round' }),
      )
    }

    /** Plus glyph of the new-chat control. */
    function PlusGlyph() {
      return h(
        'svg',
        { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M6 2.2v7.6M2.2 6h7.6', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      )
    }

    /** Folder-with-plus glyph of the add-workspace control. */
    function FolderPlusGlyph() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M1.6 4.1c0-.7.5-1.2 1.2-1.2h2.5l1.2 1.4h5.5c.7 0 1.2.5 1.2 1.2v5.1c0 .7-.5 1.2-1.2 1.2H2.8c-.7 0-1.2-.5-1.2-1.2z',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M7 6.9v3.2M5.4 8.5h3.2', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      )
    }

    /** Folder glyph of the collapsed-rail control. */
    function FolderGlyph() {
      return h(
        'svg',
        { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M2 4.6c0-.8.6-1.4 1.4-1.4h2.8l1.4 1.6h4.9c.8 0 1.4.6 1.4 1.4v5.4c0 .8-.6 1.4-1.4 1.4H3.4c-.8 0-1.4-.6-1.4-1.4z',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * Read the browser-local manual order.
     * @returns workspace ids and per-workspace chat ids.
     */
    function readManualOrder() {
      try {
        if (typeof localStorage === 'undefined') return { workspaces: [], sessions: {} }
        const raw = localStorage.getItem(ORDER_KEY)
        const parsed = raw === null ? null : JSON.parse(raw)
        const workspaces = parsed !== null && Array.isArray(parsed.workspaces) ? parsed.workspaces.filter(id => typeof id === 'string') : []
        const sessions = parsed !== null && parsed.sessions !== null && typeof parsed.sessions === 'object' ? parsed.sessions : {}
        return { workspaces, sessions }
      } catch (error) {
        console.error('[projects-board] read order', error)
        return { workspaces: [], sessions: {} }
      }
    }

    /**
     * Persist the browser-local manual order.
     * @param value - workspace ids and per-workspace chat ids.
     * @returns nothing.
     */
    function writeManualOrder(value) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(ORDER_KEY, JSON.stringify(value))
      } catch (error) {
        console.error('[projects-board] save order', error)
      }
    }

    /**
     * Move one id before another inside a list, appending unknown ids in place.
     * @param source - list of ids.
     * @param moved - id to move.
     * @param before - id to insert before.
     * @returns the reordered list.
     */
    function moveBefore(source, moved, before) {
      const list = [...source]
      const from = list.indexOf(moved)
      const to = list.indexOf(before)
      if (from < 0 || to < 0 || from === to) return list
      const [item] = list.splice(from, 1)
      list.splice(list.indexOf(before), 0, item)
      return list
    }

    /** Filter chips of the browser, in display order. */
    const BROWSER_TONES = ['attention', 'running', 'unread', 'error', 'finished']
    /** Locale keys of each chip label. */
    const BROWSER_TONE_KEYS = {
      attention: 'settings.attention',
      running: 'settings.running',
      unread: 'settings.unread',
      error: 'settings.error',
      finished: 'settings.finished',
    }

    /** Border colours per chat tone. */
    const TONE_COLORS = {
      attention: 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary))',
      running: 'var(--dsw-alias-state-warn-primary)',
      unread: 'var(--dsw-alias-state-success-primary)',
      error: 'var(--dsw-alias-state-error-primary)',
    }

    /**
     * Vertical multi-colour gradient from the tones a workspace contains.
     * @param tones - tone ids in display order.
     * @returns a CSS gradient value, or undefined.
     */
    function toneGradient(tones) {
      if (!Array.isArray(tones) || tones.length === 0) return undefined
      const step = 100 / tones.length
      return (
        'linear-gradient(180deg, ' +
        tones.map((tone, index) => `${TONE_COLORS[tone]} ${index * step}% ${(index + 1) * step}%`).join(', ') +
        ')'
      )
    }

    /**
     * Our occupant of `sidebar.workspaces`: search, filters, sorting, folding,
     * row menus, renaming and archiving over the live Client projections.
     * @param props - slot props (`wide`) plus the registration's inject.
     * @returns the browser, or null in the collapsed rail.
     */
    function WorkspaceBrowser(props) {
      const { tr, openSession, sort, visible, workspaceActions } = props
      const snapshot = useSnapshot(props.board)
      const statuses = useStatuses(props)
      const now = useNow()
      const sortMode = useSnapshot(sort)
      const visibleState = useSnapshot(visible)
      const prefs = useSnapshot(props.prefs)
      const view = React.useMemo(
        () => deriveBoard(snapshot, statuses, tr, sortMode, visibleState, prefs.showArchived === true),
        [snapshot, statuses, tr, sortMode, visibleState, prefs.showArchived],
      )
      const projectBySession = React.useMemo(() => {
        const map = new Map()
        for (const project of snapshot.projects || []) {
          for (const entry of project.sessions || []) map.set(entry.sessionId, project.title)
          for (const entry of project.archivedSessions || []) map.set(entry.sessionId, project.title)
        }
        return map
      }, [snapshot])
      const [query, setQuery] = React.useState('')
      const [searchOpen, setSearchOpen] = React.useState(false)
      const [menu, setMenu] = React.useState(null)
      const [draft, setDraft] = React.useState(null)
      const [failure, setFailure] = React.useState('')
      const [transientKey, setTransientKey] = React.useState(null)
      const [adding, setAdding] = React.useState(false)
      const [pathDraft, setPathDraft] = React.useState('')
      const [answeringApproval, setAnsweringApproval] = React.useState(undefined)
      const [approvalFailure, setApprovalFailure] = React.useState('')
      const [shownCounts, setShownCounts] = React.useState({})
      const [archivedCounts, setArchivedCounts] = React.useState({})
      const [removing, setRemoving] = React.useState(null)
      const [restoring, setRestoring] = React.useState(null)
      const [hoverCard, setHoverCard] = React.useState(null)
      const [order, setOrder] = React.useState(readManualOrder)
      const [dragState, setDragState] = React.useState(null)
      const dragRef = React.useRef(null)
      const [contentHits, setContentHits] = React.useState(null)
      const [searchState, setSearchState] = React.useState({ phase: 'idle' })
      const [dropTarget, setDropTarget] = React.useState(null)
      const menuRef = React.useRef(null)
      const rootRef = React.useRef(null)

      React.useEffect(() => {
        if (menu === null || typeof document === 'undefined') return undefined
        const onPointer = event => {
          const root = rootRef.current
          const menuElement = menuRef.current
          if (menuElement !== null && event.target instanceof Node && menuElement.contains(event.target)) return
          if (root !== null && event.target instanceof Node && root.contains(event.target)) return
          setMenu(null)
        }
        const onKey = event => {
          if (event.key === 'Escape') setMenu(null)
        }
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onPointer)
          document.removeEventListener('keydown', onKey)
        }
      }, [menu])

      React.useEffect(() => {
        const text = query.trim()
        if (text.length < 2 || typeof props.searchSessions !== 'function') {
          setContentHits(null)
          setSearchState({ phase: 'idle' })
          return undefined
        }
        let cancelled = false
        setSearchState({ phase: 'loading' })
        const timer = setTimeout(() => {
          Promise.resolve(props.searchSessions(text))
            .then(value => {
              if (cancelled || value === null || value === undefined) return
              if (value.ok === true) {
                setContentHits(Array.isArray(value.items) ? value.items : [])
                setSearchState({ phase: 'ready' })
              } else {
                setContentHits(null)
                setSearchState({ phase: 'failed', message: value.message === undefined ? '' : String(value.message) })
              }
            })
            .catch(error => {
              if (cancelled) return
              console.error('[projects-board] content search', error)
              setContentHits(null)
              setSearchState({ phase: 'failed', message: error instanceof Error ? error.message : String(error) })
            })
        }, 250)
        return () => {
          cancelled = true
          clearTimeout(timer)
        }
      }, [query, props.searchSessions])

      if (props.wide === false) {
        const attention = view.projects.reduce((sum, project) => sum + project.attention.length, 0)
        return h(
          'div',
          { className: 'dsb-rail' },
          h(StyleSheet),
          h(
            'button',
            {
              type: 'button',
              className: 'dsb-railBtn',
              title: tr('probeTitle'),
              'aria-label': tr('probeTitle'),
              onClick: () => {
                try {
                  props.expandSidebar()
                } catch (error) {
                  console.error('[projects-board] expand sidebar', error)
                }
              },
            },
            h(FolderGlyph),
            attention > 0 ? h('span', { className: 'dsb-railBadge' }, String(attention)) : null,
          ),
        )
      }

      const actions = workspaceActions === undefined || workspaceActions === null ? {} : workspaceActions
      const overrides = prefs.expanded !== undefined && prefs.expanded !== null && typeof prefs.expanded === 'object' ? prefs.expanded : {}
      const activeKey = view.activeProjectKey
      const isExpanded = project => {
        if (transientKey === project.key && activeKey === project.key) return true
        if (overrides[project.key] !== undefined) return overrides[project.key] === true
        if (project.attention.length > 0 || project.failed.length > 0) return true
        if (activeKey !== undefined && activeKey === project.key) return true
        if (project.unread.length > 0 && prefs.autoExpandUnread !== false) return true
        return false
      }
      const setExpanded = (key, value) => props.prefs.update({ expanded: { ...overrides, [key]: value } })
      const needle = query.trim().toLowerCase()
      const matches = value => needle === '' || String(value === undefined || value === null ? '' : value).toLowerCase().includes(needle)
      const groups = []
      const cutoff = prefs.timeRange === 'all' || prefs.timeRange === undefined ? 0 : Date.now() - Number(prefs.timeRange) * DAY
      const inRange = entry => cutoff === 0 || (entry.updatedAt || 0) >= cutoff
      for (const project of view.projects) {
        const wholeGroup = matches(project.title) || matches(project.path)
        const sessions = (wholeGroup ? project.sessions : project.sessions.filter(entry => matches(entry.title))).filter(inRange)
        const archivedSessions =
          prefs.showArchived === true
            ? (project.archivedSessions || []).filter(entry => wholeGroup || matches(entry.title)).filter(inRange)
            : []
        if (sessions.length === 0 && archivedSessions.length === 0) continue
        const tones = []
        if (project.attention.length > 0) tones.push('attention')
        if (project.failed.length > 0) tones.push('error')
        if (project.running.length > 0) tones.push('running')
        if (project.unread.length > 0) tones.push('unread')
        const shown = shownCounts[project.key] === undefined ? 5 : shownCounts[project.key]
        let orderedSessions = sessions
        if (sortMode === 'manual') {
          const saved = Array.isArray(order.sessions[project.key]) ? order.sessions[project.key] : []
          const ranks = new Map(saved.map((id, index) => [id, index]))
          orderedSessions = [...sessions].sort((left, right) => {
            const leftRank = ranks.has(left.sessionId) ? ranks.get(left.sessionId) : Number.MAX_SAFE_INTEGER
            const rightRank = ranks.has(right.sessionId) ? ranks.get(right.sessionId) : Number.MAX_SAFE_INTEGER
            return leftRank - rightRank
          })
        }
        const visibleSessions = orderedSessions.slice(0, shown)
        const archivedShown = archivedCounts[project.key] === undefined ? 5 : archivedCounts[project.key]
        const visibleArchived = archivedSessions.slice(0, archivedShown)
        groups.push({
          ...project,
          sessions: visibleSessions,
          remaining: sessions.length - visibleSessions.length,
          archivedSessions: visibleArchived,
          archivedRemaining: archivedSessions.length - visibleArchived.length,
          tones,
          expanded: needle !== '' ? true : isExpanded(project),
        })
      }

      const dialogSpot = event => {
        const root = rootRef.current
        const viewWidth = typeof window === 'undefined' ? 1024 : window.innerWidth
        const viewHeight = typeof window === 'undefined' ? 768 : window.innerHeight
        let x = 12
        let y = 40
        let left = 8
        let top = 30
        if (event !== undefined && event !== null && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
          x = Math.min(Math.max(4, event.clientX), Math.max(4, viewWidth - 260))
          y = Math.min(Math.max(4, event.clientY + 6), Math.max(4, viewHeight - 170))
          if (root !== null) {
            const rect = root.getBoundingClientRect()
            left = Math.min(Math.max(4, event.clientX - rect.left), Math.max(4, rect.width - 250))
            top = Math.min(Math.max(4, event.clientY - rect.top + 6), Math.max(4, rect.height - 170))
          }
        }
        return { x, y, left, top }
      }
      const dialogStyle = spot =>
        createPortal === undefined || typeof document === 'undefined'
          ? { position: 'absolute', left: spot.left, top: spot.top, right: 'auto', width: 240 }
          : { position: 'fixed', left: spot.x, top: spot.y, right: 'auto', width: 250 }
      const portalOrSelf = node =>
        createPortal === undefined || typeof document === 'undefined' ? node : createPortal(node, document.body)
      const startDrag = (event, payload) => {
        dragRef.current = payload
        setDragState(payload)
        try {
          if (event !== undefined && event !== null && event.dataTransfer !== undefined && event.dataTransfer !== null) {
            event.dataTransfer.setData('text/plain', payload.kind + ':' + payload.id)
          }
        } catch (error) {
          console.error('[projects-board] drag start', error)
        }
      }
      const overDrag = (event, payload) => {
        const current = dragRef.current
        if (current === null || current.kind !== payload.kind) return
        event.preventDefault()
        setDropTarget(payload)
      }
      const dropOn = (event, payload) => {
        event.preventDefault()
        const source = dragRef.current
        dragRef.current = null
        setDragState(null)
        setDropTarget(null)
        if (source === null || source.kind !== payload.kind) return
        if (source.kind === 'workspace') {
          const ids = groups.map(group => group.workspaceId).filter(id => id !== null && id !== undefined)
          const base = [...order.workspaces.filter(id => ids.includes(id)), ...ids.filter(id => !order.workspaces.includes(id))]
          const value = { ...order, workspaces: moveBefore(base, source.id, payload.id) }
          setOrder(value)
          writeManualOrder(value)
          if (sortMode !== 'manual') sort.set('manual')
          if (typeof actions.insertWorkspaceBefore === 'function') run(() => actions.insertWorkspaceBefore(source.id, payload.id))
          return
        }
        if (source.key !== payload.key) return
        const group = groups.find(item => item.key === payload.key)
        const ids = (group === undefined ? [] : group.sessions).map(entry => entry.sessionId)
        const saved = Array.isArray(order.sessions[payload.key]) ? order.sessions[payload.key] : []
        const base = [...saved.filter(id => ids.includes(id)), ...ids.filter(id => !saved.includes(id))]
        const value = { ...order, sessions: { ...order.sessions, [payload.key]: moveBefore(base, source.id, payload.id) } }
        setOrder(value)
        writeManualOrder(value)
        if (sortMode !== 'manual') sort.set('manual')
        if (typeof actions.insertSessionBefore === 'function') run(() => actions.insertSessionBefore(payload.key, source.id, payload.id))
      }
      const run = async action => {
        setFailure('')
        try {
          await action()
        } catch (error) {
          console.error('[projects-board] action', error)
          setFailure(tr('actionFailed'))
        }
      }
      const toggleFold = project => {
        const willExpand = !isExpanded(project)
        setTransientKey(null)
        setExpanded(project.key, willExpand)
        if (!willExpand && shownCounts[project.key] !== undefined) {
          const next = { ...shownCounts }
          delete next[project.key]
          setShownCounts(next)
        }
        if (!willExpand && archivedCounts[project.key] !== undefined) {
          const next = { ...archivedCounts }
          delete next[project.key]
          setArchivedCounts(next)
        }
      }
      const activateProject = project => {
        const expandedNow = isExpanded(project)
        setTransientKey(null)
        if (expandedNow) {
          if (overrides[project.key] === undefined) setExpanded(project.key, true)
        } else {
          setTransientKey(project.key)
        }
        const current = project.sessions.find(entry => entry.open === true)
        const target = current === undefined ? project.newest : current
        if (target !== undefined) openSession(target.sessionId)
      }

      if (sortMode === 'manual') {
        const ranks = new Map(order.workspaces.map((id, index) => [id, index]))
        groups.sort((left, right) => {
          const leftRank = ranks.has(left.workspaceId) ? ranks.get(left.workspaceId) : Number.MAX_SAFE_INTEGER
          const rightRank = ranks.has(right.workspaceId) ? ranks.get(right.workspaceId) : Number.MAX_SAFE_INTEGER
          return leftRank - rightRank
        })
      }

      const approvals = []
      for (const project of groups) {
        for (const entry of project.sessions) {
          const interaction = entry.pendingInteraction
          if (
            entry.pending === 'approval' &&
            interaction !== undefined &&
            interaction !== null &&
            interaction.answerable !== false &&
            typeof interaction.answer === 'function'
          ) {
            approvals.push({ project, entry, interaction })
          }
        }
      }
      const allExpanded = groups.length > 0 && groups.every(group => group.expanded)
      const toggleAll = () => {
        setTransientKey(null)
        const next = { ...overrides }
        for (const group of groups) next[group.key] = !allExpanded
        props.prefs.update({ expanded: next })
      }
      const answerApproval = async (item, outcome) => {
        setAnsweringApproval(item.interaction.key === undefined ? item.entry.sessionId : item.interaction.key)
        setApprovalFailure('')
        try {
          await item.interaction.answer(outcome)
        } catch (error) {
          console.error('[projects-board] answer approval', error)
          setApprovalFailure(tr('approvalFailed'))
        } finally {
          setAnsweringApproval(undefined)
        }
      }
      const submitWorkspace = () => {
        const path = pathDraft.trim()
        if (path === '' || typeof actions.createWorkspace !== 'function') return
        run(async () => {
          const created = await actions.createWorkspace(path)
          setAdding(false)
          setPathDraft('')
          if (created !== undefined && created !== null && created.workspaceId !== undefined) props.openWorkspace(created.workspaceId)
        })
      }
      const addWorkspace = () => {
        if (typeof actions.createWorkspace !== 'function') return
        if (typeof actions.pickDirectory !== 'function') {
          setAdding(true)
          return
        }
        run(async () => {
          const picked = await actions.pickDirectory()
          if (picked === undefined || picked === null || picked === '') return
          const created = await actions.createWorkspace(String(picked))
          if (created !== undefined && created !== null && created.workspaceId !== undefined) props.openWorkspace(created.workspaceId)
        })
      }
      const startRename = (kind, id, value) => {
        setMenu(null)
        setDraft({ kind, id, value })
      }
      const commitDraft = () => {
        const current = draft
        setDraft(null)
        if (current === null) return
        const value = String(current.value === undefined ? '' : current.value).trim()
        if (value === '') return
        if (current.kind === 'session' && typeof actions.renameSession === 'function') run(() => actions.renameSession(current.id, value))
        if (current.kind === 'workspace' && typeof actions.renameWorkspace === 'function') run(() => actions.renameWorkspace(current.id, value))
      }
      const copyText = (value, done) => {
        setMenu(null)
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(String(value))
          }
        } catch (error) {
          console.error('[projects-board] copy', error)
        }
        if (typeof done === 'function') done()
      }
      const copyId = id => copyText(id)
      const renameInput = (kind, id, value) =>
        h('input', {
          className: 'dsb-rename',
          autoFocus: true,
          value: value,
          placeholder: tr('renamePlaceholder'),
          onClick: event => event.stopPropagation(),
          onKeyDown: event => {
            if (event.key === 'Enter') commitDraft()
            if (event.key === 'Escape') setDraft(null)
          },
          onBlur: () => setDraft(null),
          onChange: event => setDraft({ kind, id, value: event.target.value }),
        })
      const openMenuAt = (payload, event) => {
        const root = rootRef.current
        let x = 8
        let y = 28
        let left = 8
        let top = 28
        if (event !== undefined && event !== null && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
          const viewWidth = typeof window === 'undefined' ? 1024 : window.innerWidth
          const viewHeight = typeof window === 'undefined' ? 768 : window.innerHeight
          x = Math.min(Math.max(4, event.clientX), Math.max(4, viewWidth - 250))
          y = Math.min(Math.max(4, event.clientY), Math.max(4, viewHeight - 380))
          if (root !== null) {
            const rect = root.getBoundingClientRect()
            left = Math.min(Math.max(4, event.clientX - rect.left), Math.max(4, rect.width - 200))
            top = Math.min(Math.max(4, event.clientY - rect.top), Math.max(4, rect.height - 360))
          }
        }
        setMenu({ ...payload, x, y, left, top })
      }
      const menuItem = (key, label, onClick) =>
        h('button', { key, type: 'button', role: 'menuitem', className: 'dsb-menuItem', onClick }, label)
      const menuNode = (() => {
        if (menu === null) return null
        if (menu.kind === 'view') {
          const items = [h('div', { className: 'dsb-menuTitle', key: 'sortTitle' }, tr('sortLabel'))]
          for (const id of SORTS) {
            items.push(
              h(
                'button',
                {
                  key: 'sort-' + id,
                  type: 'button',
                  role: 'menuitemradio',
                  'aria-checked': sortMode === id ? 'true' : 'false',
                  className: 'dsb-menuItem',
                  onClick: () => {
                    sort.set(id)
                    setMenu(null)
                  },
                },
                h('span', { className: 'dsb-menuCheck' }, sortMode === id ? h(CheckIcon) : null),
                tr(SORT_LABEL_KEYS[id]),
              ),
            )
          }
          items.push(h('div', { className: 'dsb-menuSeparator', key: 'sortSep' }))
          items.push(h('div', { className: 'dsb-menuTitle', key: 'filterTitle' }, tr('filterTitle')))
          items.push(
            h(
              'div',
              { className: 'dsb-periodRow', key: 'filterRow', role: 'group', 'aria-label': tr('filterTitle') },
              BROWSER_TONES.map(tone =>
                h(
                  'button',
                  {
                    key: tone,
                    type: 'button',
                    className: 'dsb-periodBtn',
                    'data-tone': tone,
                    'aria-pressed': visibleState[tone] === false ? 'false' : 'true',
                    onClick: () => visible.toggle(tone),
                  },
                  h('span', { className: 'dsb-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
                  tr(BROWSER_TONE_KEYS[tone]),
                ),
              ),
            ),
          )
          items.push(h('div', { className: 'dsb-menuSeparator', key: 'filterSep' }))
          items.push(h('div', { className: 'dsb-menuTitle', key: 'periodTitle' }, tr('periodTitle')))
          items.push(
            h(
              'div',
              { className: 'dsb-periodRow', key: 'periodRow', role: 'group', 'aria-label': tr('periodTitle') },
              TIME_RANGE_VALUES.map(value =>
                h(
                  'button',
                  {
                    key: value,
                    type: 'button',
                    className: 'dsb-periodBtn',
                    'aria-pressed': (prefs.timeRange === undefined ? 'all' : prefs.timeRange) === value ? 'true' : 'false',
                    onClick: () => props.prefs.update({ timeRange: value }),
                  },
                  tr(TIME_RANGE_LABEL_KEYS[value]),
                ),
              ),
            ),
          )
          items.push(h('div', { className: 'dsb-menuSeparator', key: 'periodSep' }))
          items.push(
            h(
              'button',
              {
                key: 'archived',
                type: 'button',
                role: 'menuitemcheckbox',
                'aria-checked': prefs.showArchived === true ? 'true' : 'false',
                className: 'dsb-menuItem',
                onClick: () => props.prefs.update({ showArchived: prefs.showArchived !== true }),
              },
              h('span', { className: 'dsb-menuCheck' }, prefs.showArchived === true ? h(CheckIcon) : null),
              tr('showArchived'),
            ),
          )
          return h(
            'div',
            {
              className: 'dsb-menuBox',
              role: 'menu',
              'aria-label': tr('viewLabel'),
              ref: menuRef,
              style:
                createPortal === undefined
                  ? { position: 'absolute', left: menu.left, top: menu.top }
                  : { position: 'fixed', left: menu.x, top: menu.y },
            },
            items,
          )
        }
        const items = []
        if (menu.kind === 'session') {          const archived = menu.archived === true
          if (!archived) items.push(menuItem('open', tr('actOpen'), () => { setMenu(null); openSession(menu.id) }))
          if (!archived && typeof actions.renameSession === 'function') items.push(menuItem('rename', tr('actRename'), () => startRename('session', menu.id, menu.title)))
          if (!archived && menu.pinned !== true && typeof actions.pinSession === 'function') items.push(menuItem('pin', tr('actPin'), () => { setMenu(null); run(() => actions.pinSession(menu.id)) }))
          if (!archived && menu.pinned === true && typeof actions.unpinSession === 'function') items.push(menuItem('unpin', tr('actUnpin'), () => { setMenu(null); run(() => actions.unpinSession(menu.id)) }))
          if (!archived && typeof actions.archiveSession === 'function') items.push(menuItem('archive', tr('actArchive'), () => { setMenu(null); run(() => actions.archiveSession(menu.id)) }))
          if (archived && typeof actions.unarchiveSession === 'function') items.push(menuItem('restore', tr('actRestore'), () => { setMenu(null); run(() => actions.unarchiveSession(menu.id)) }))
          items.push(menuItem('copy', tr('actCopyId'), () => copyId(menu.id)))
        } else {
          if (menu.id !== null && menu.id !== undefined) {
            items.push(
              menuItem('new-chat', tr('newChat'), () => {
                setMenu(null)
                props.openWorkspace(menu.id)
              }),
            )
          }
          if (typeof actions.renameWorkspace === 'function' && menu.id !== null && menu.id !== undefined) items.push(menuItem('rename-ws', tr('actRename'), () => startRename('workspace', menu.id, menu.title)))
          if (typeof actions.openPath === 'function' && typeof menu.path === 'string' && menu.path !== '') {
            items.push(
              menuItem('open-folder', tr('actOpenFolder'), () => {
                setMenu(null)
                run(() => actions.openPath(menu.path, 'open'))
              }),
            )
          }
          if (typeof menu.path === 'string' && menu.path !== '') items.push(menuItem('copy-path', tr('actCopyPath'), () => copyText(menu.path)))
          if (typeof actions.removeWorkspace === 'function' && menu.id !== null && menu.id !== undefined) {
            items.push(
              menuItem('delete-ws', tr('actDeleteWorkspace'), event => {
                setMenu(null)
                setRemoving({ id: menu.id, title: menu.title, spot: dialogSpot(event) })
              }),
            )
          }
          items.push(menuItem('copy-ws', tr('actCopyId'), () => copyId(menu.id)))
        }
        return h(
          'div',
          {
            className: 'dsb-menuBox',
            role: 'menu',
            'aria-label': menu.title === undefined ? tr('moreLabel') : String(menu.title),
            ref: menuRef,
            style:
              createPortal === undefined
                ? { position: 'absolute', left: menu.left, top: menu.top }
                : { position: 'fixed', left: menu.x, top: menu.y },
          },
          h('div', { className: 'dsb-menuTitle' }, menu.title === undefined ? tr('moreLabel') : String(menu.title)),
          items,
        )
      })()
      const menuRendered =
        menuNode === null || createPortal === undefined || typeof document === 'undefined'
          ? menuNode
          : createPortal(menuNode, document.body)
      const cardStyle =
        hoverCard === null
          ? undefined
          : (() => {
              const viewWidth = typeof window === 'undefined' ? 1024 : window.innerWidth
              const viewHeight = typeof window === 'undefined' ? 768 : window.innerHeight
              const x = Math.min(Math.max(8, hoverCard.x + 14), Math.max(8, viewWidth - 250))
              const y = Math.min(Math.max(8, hoverCard.y + 14), Math.max(8, viewHeight - 170))
              if (createPortal === undefined || typeof document === 'undefined') {
                const root = rootRef.current
                const rect = root === null ? { left: 0, top: 0 } : root.getBoundingClientRect()
                return { position: 'absolute', left: Math.max(4, x - rect.left), top: Math.max(4, y - rect.top) }
              }
              return { position: 'fixed', left: x, top: y }
            })()
      const cardNode =
        hoverCard === null
          ? null
          : h(
              'div',
              { className: 'dsb-card', role: 'tooltip', style: cardStyle },
              h('div', { className: 'dsb-cardTitle' }, hoverCard.entry.title),
              h(
                'div',
                { className: 'dsb-cardRow' },
                h('span', { className: 'dsb-cardKey' }, tr('cardProject')),
                h('span', { className: 'dsb-cardValue' }, hoverCard.title),
              ),
              hoverCard.path === ''
                ? null
                : h(
                    'div',
                    { className: 'dsb-cardRow' },
                    h('span', { className: 'dsb-cardKey' }, tr('cardPath')),
                    h('span', { className: 'dsb-cardValue', title: hoverCard.path }, hoverCard.path),
                  ),
              h(
                'div',
                { className: 'dsb-cardRow' },
                h('span', { className: 'dsb-cardKey' }, tr('cardTime')),
                h('span', { className: 'dsb-cardValue' }, relativeTime(hoverCard.entry.updatedAt, tr, now)),
              ),
              h(
                'div',
                { className: 'dsb-cardRow' },
                h('span', { className: 'dsb-cardKey' }, tr('cardStatus')),
                h('span', { className: 'dsb-cardValue', 'data-tone': hoverCard.entry.tone }, hoverCard.entry.label),
              ),
            )
      const cardRendered = cardNode === null ? null : portalOrSelf(cardNode)

      return h(
        'div',
        { className: 'dsb-browser', ref: rootRef, 'data-density': prefs.density === 'compact' ? 'compact' : 'normal' },
        h(StyleSheet),
        h(
          'div',
          { className: 'dsb-browserHead' },
          searchOpen
            ? h('input', {
                className: 'dsb-search',
                type: 'search',
                autoFocus: true,
                value: query,
                placeholder: tr('searchPlaceholder'),
                'aria-label': tr('searchLabel'),
                onChange: event => setQuery(event.target.value),
                onKeyDown: event => {
                  if (event.key === 'Escape') {
                    setQuery('')
                    setSearchOpen(false)
                  }
                },
              })
            : h('span', { className: 'dsb-browserTitle' }, tr('probeTitle')),
          h(
            'span',
            { className: 'dsb-browserTools' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsb-iconBtn',
                title: tr('searchLabel'),
                'aria-label': tr('searchLabel'),
                'aria-pressed': searchOpen ? 'true' : 'false',
                onClick: () => {
                  if (searchOpen) {
                    setQuery('')
                    setSearchOpen(false)
                  } else {
                    setSearchOpen(true)
                  }
                },
              },
              h(SearchGlyph),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsb-iconBtn',
                title: tr('viewLabel'),
                'aria-label': tr('viewLabel'),
                'aria-haspopup': 'menu',
                'aria-expanded': menu !== null && menu.kind === 'view' ? 'true' : 'false',
                onClick: event => {
                  if (menu !== null && menu.kind === 'view') {
                    setMenu(null)
                    return
                  }
                  openMenuAt({ kind: 'view' }, event)
                },
              },
              h(SlidersGlyph),
            ),
            groups.length === 0
              ? null
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-iconBtn',
                    title: allExpanded ? tr('collapseAll') : tr('expandAll'),
                    'aria-label': allExpanded ? tr('collapseAll') : tr('expandAll'),
                    'aria-pressed': allExpanded ? 'true' : 'false',
                    onClick: toggleAll,
                  },
                  h(ExpandAllIcon, { allExpanded }),
                ),
            typeof actions.createWorkspace === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-iconBtn',
                    title: tr('addWorkspace'),
                    'aria-label': tr('addWorkspace'),
                    'aria-haspopup': 'dialog',
                    'aria-expanded': adding ? 'true' : 'false',
                    onClick: () => {
                      if (adding) {
                        setAdding(false)
                        setPathDraft('')
                      } else {
                        addWorkspace()
                      }
                    },
                  },
                  h(FolderPlusGlyph),
                )
              : null,
          ),
        ),
        h(
          'div',
          { className: 'dsb-chips' },
          BROWSER_TONES.map(tone => {
            const count = prefs.countMode === 'chats' ? view.totals.chats[tone] : view.totals[tone]
            if (count === 0) return null
            return h(
              'button',
              {
                key: tone,
                type: 'button',
                className: 'dsb-chip',
                'data-tone': tone,
                'data-visible': visibleState[tone] === false ? 'false' : 'true',
                'aria-pressed': visibleState[tone] === false ? 'false' : 'true',
                title: tr(BROWSER_TONE_KEYS[tone]),
                onClick: () => visible.toggle(tone),
              },
              h('span', { className: 'dsb-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
              h('span', { className: 'dsb-chipCount' }, String(count)),
            )
          }),
          h(
            'button',
            {
              type: 'button',
              className: 'dsb-chip dsb-chipAll',
              'data-active': BROWSER_TONES.every(tone => visibleState[tone] !== false) ? 'true' : 'false',
              title: tr('showAllStatuses'),
              'aria-label': tr('showAllStatuses'),
              onClick: () => visible.reset(),
            },
            tr('chipAll'),
          ),
        ),
        needle.length >= 2
          ? h(
              'div',
              { className: 'dsb-hits' },
              h(
                'div',
                { className: 'dsb-hitsTitle' },
                tr('searchInContent'),
                contentHits === null ? '' : ' · ' + String(contentHits.length),
              ),
              searchState.phase === 'failed'
                ? h('div', { className: 'dsb-hitsHint' }, tr('searchUnavailable', { message: searchState.message === '' ? '—' : searchState.message }))
                : null,
              searchState.phase === 'ready' && (contentHits === null || contentHits.length === 0)
                ? h('div', { className: 'dsb-hitsHint' }, tr('searchNoHits'))
                : null,
              contentHits === null
                ? null
                : contentHits.map(hit => {
                    const projectTitle = projectBySession.get(hit.sessionId)
                    const snippet = String(hit.snippet === undefined ? '' : hit.snippet)
                    return h(
                      'button',
                      {
                        key: 'hit-' + String(hit.sessionId),
                        type: 'button',
                        className: 'dsb-hit',
                        title: projectTitle === undefined ? snippet : snippet + ' — ' + String(projectTitle),
                        onClick: () => openSession(hit.sessionId),
                      },
                      h('span', { className: 'dsb-hitText' }, snippet),
                      projectTitle === undefined ? null : h('span', { className: 'dsb-hitProject' }, String(projectTitle)),
                    )
                  }),
            )
          : null,
        adding
          ? h(
              'div',
              { className: 'dsb-addBox', role: 'dialog', 'aria-label': tr('addWorkspace') },
              h('input', {
                className: 'dsb-addInput',
                autoFocus: true,
                value: pathDraft,
                placeholder: tr('addWorkspacePlaceholder'),
                'aria-label': tr('addWorkspace'),
                onChange: event => setPathDraft(event.target.value),
                onKeyDown: event => {
                  if (event.key === 'Enter') submitWorkspace()
                  if (event.key === 'Escape') {
                    setAdding(false)
                    setPathDraft('')
                  }
                },
              }),
              h(
                'span',
                { className: 'dsb-addActions' },
                h('button', { type: 'button', className: 'dsb-actBtn dsb-actPrimary', onClick: submitWorkspace }, tr('addWorkspaceCreate')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-actBtn',
                    onClick: () => {
                      setAdding(false)
                      setPathDraft('')
                    },
                  },
                  tr('cancel'),
                ),
              ),
            )
          : null,
        removing === null
          ? null
          : portalOrSelf(
              h(
                'div',
                { className: 'dsb-addBox', role: 'dialog', 'aria-label': tr('actDeleteWorkspace'), style: dialogStyle(removing.spot) },
                h('span', { className: 'dsb-dialogTitle' }, removing.title === undefined ? tr('actDeleteWorkspace') : String(removing.title)),
                h('span', { className: 'dsb-dialogHint' }, tr('deleteWorkspaceHint')),
                h(
                  'span',
                  { className: 'dsb-addActions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsb-actBtn dsb-actDanger',
                      onClick: () => {
                        const target = removing
                        setRemoving(null)
                        if (target !== null) run(() => actions.removeWorkspace(target.id))
                      },
                    },
                    tr('deleteWorkspaceConfirm'),
                  ),
                  h('button', { type: 'button', className: 'dsb-actBtn', onClick: () => setRemoving(null) }, tr('cancel')),
                ),
              ),
            ),
        restoring === null
          ? null
          : portalOrSelf(
              h(
                'div',
                { className: 'dsb-addBox', role: 'dialog', 'aria-label': tr('actOpenArchived'), style: dialogStyle(restoring.spot) },
                h('span', { className: 'dsb-dialogTitle' }, restoring.title === undefined ? tr('actOpenArchived') : String(restoring.title)),
                h('span', { className: 'dsb-dialogHint' }, tr('restoreArchivedHint')),
                h(
                  'span',
                  { className: 'dsb-addActions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsb-actBtn dsb-actPrimary',
                      onClick: () => {
                        const target = restoring
                        setRestoring(null)
                        if (target === null) return
                        run(async () => {
                          if (typeof actions.unarchiveSession === 'function') await actions.unarchiveSession(target.sessionId)
                          openSession(target.sessionId)
                        })
                      },
                    },
                    tr('actOpenArchived'),
                  ),
                  h('button', { type: 'button', className: 'dsb-actBtn', onClick: () => setRestoring(null) }, tr('cancel')),
                ),
              ),
            ),
        approvals.length === 0 || prefs.inlineApprovals === false
          ? null
          : h(
              'div',
              { className: 'dsb-approval' },
              h(
                'div',
                { className: 'dsb-approvalTexts' },
                h('span', { className: 'dsb-approvalText' }, approvals[0].entry.title),
                h(
                  'span',
                  { className: 'dsb-approvalSub' },
                  approvals[0].interaction.toolName === undefined
                    ? tr('approvalNeededGeneric')
                    : String(approvals[0].interaction.toolName),
                ),
              ),
              approvals.length > 1
                ? h('span', { className: 'dsb-approvalMore' }, tr('approvalMore', { count: approvals.length - 1 }))
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-approvalAllow',
                  title: tr('approvalAllow'),
                  'aria-label': tr('approvalAllow'),
                  disabled: answeringApproval !== undefined,
                  onClick: () => answerApproval(approvals[0], 'allowed-once'),
                },
                h(CheckIcon),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-approvalReject',
                  title: tr('approvalReject'),
                  'aria-label': tr('approvalReject'),
                  disabled: answeringApproval !== undefined,
                  onClick: () => answerApproval(approvals[0], 'rejected'),
                },
                h(CloseIcon),
              ),
            ),
        approvalFailure === '' ? null : h('p', { className: 'dsb-browserError' }, approvalFailure),
        menuRendered,
        cardRendered,
        h(
          'div',
          { className: 'dsb-browserList' },
          groups.length === 0 ? h('p', { className: 'dsb-empty' }, needle === '' ? tr('emptyAll') : tr('noResults')) : null,
          groups.map(project =>
            h(
              'div',
              {
                className: 'dsb-group',
                key: project.key,
                'data-active': project.active ? 'true' : 'false',
                'data-tones': project.tones.length === 0 ? undefined : project.tones.join(' '),
                style:
                  project.tones.length === 0
                    ? undefined
                    : { borderColor: `color-mix(in srgb, ${TONE_COLORS[project.tones[0]]} 45%, var(--dsw-alias-border-l1))` },
              },
              project.tones.length === 0
                ? null
                : h('span', { className: 'dsb-groupTone', 'aria-hidden': 'true', style: { background: toneGradient(project.tones) } }),
              h(
                'div',
                {
                  className: 'dsb-groupHead',
                'data-active': project.active ? 'true' : 'false',
                draggable: true,
                'data-drop': dropTarget !== null && dropTarget.kind === 'workspace' && dropTarget.id === project.workspaceId ? 'true' : 'false',
                onDragStart: event => startDrag(event, { kind: 'workspace', id: project.workspaceId }),
                onDragOver: event => overDrag(event, { kind: 'workspace', id: project.workspaceId }),
                onDrop: event => dropOn(event, { kind: 'workspace', id: project.workspaceId }),
                onDragEnd: () => {
                  setDragState(null)
                  setDropTarget(null)
                },
                onContextMenu: event => {
                    event.preventDefault()
                    openMenuAt({ kind: 'workspace', id: project.workspaceId, title: project.title, path: project.fullPath }, event)
                  },
                },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-fold',
                    'aria-expanded': project.expanded ? 'true' : 'false',
                    'aria-label': project.expanded ? tr('collapseProject', { project: project.title }) : tr('expandProject', { project: project.title }),
                    onClick: () => toggleFold(project),
                  },
                  h(Chevron, { open: project.expanded }),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-groupOpen',
                    title: project.expanded ? tr('collapseProject', { project: project.title }) : tr('expandProject', { project: project.title }),
                    onClick: () => activateProject(project),
                  },
                  h('span', {
                    className: 'dsb-dot',
                    'data-tone': STATE_TONE[['attention', 'running', 'error', 'unread', 'finished'][project.rank]],
                    'aria-hidden': 'true',
                  }),
                  draft !== null && draft.kind === 'workspace' && draft.id === project.workspaceId
                    ? renameInput('workspace', project.workspaceId, draft.value)
                    : h('span', { className: 'dsb-groupName' }, project.title),
                ),
                project.expanded
                  ? h(
                      'span',
                      { className: 'dsb-counts' },
                      project.attention.length === 0 ? null : h('span', { className: 'dsb-count', 'data-tone': 'attention' }, String(project.attention.length)),
                      project.running.length === 0 ? null : h('span', { className: 'dsb-count', 'data-tone': 'running' }, String(project.running.length)),
                      project.failed.length === 0 ? null : h('span', { className: 'dsb-count', 'data-tone': 'error' }, String(project.failed.length)),
                      project.unread.length === 0 || prefs.showUnreadBadge === false
                        ? null
                        : h('span', { className: 'dsb-count', 'data-tone': 'unread' }, String(project.unread.length)),
                    )
                  : h('span', { className: 'dsb-collapsedDate' }, relativeTime(project.latestAt, tr, now)),
                project.workspaceId === null || project.workspaceId === undefined
                  ? null
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsb-moreBtn dsb-newChat',
                        title: tr('newChat'),
                        'aria-label': tr('newChat'),
                        onClick: event => {
                          if (event !== undefined && event !== null && typeof event.stopPropagation === 'function') event.stopPropagation()
                          props.openWorkspace(project.workspaceId)
                        },
                      },
                      h(PlusGlyph),
                    ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-moreBtn dsb-wsMore',
                    title: tr('moreLabel'),
                    'aria-label': tr('moreLabel'),
                    onClick: event => openMenuAt({ kind: 'workspace', id: project.workspaceId, title: project.title, path: project.fullPath }, event),
                  },
                  '⋯',
                ),
              ),
              project.expanded
                ? [
                    ...project.sessions.map(entry =>
                      h(
                        'div',
                        {
                          className: 'dsb-row',
                          key: entry.sessionId,
                          'data-active': entry.open ? 'true' : 'false',
                          'data-tone': entry.tone,
                          draggable: true,
                          'data-drop': dropTarget !== null && dropTarget.kind === 'session' && dropTarget.id === entry.sessionId ? 'true' : 'false',
                          onDragStart: event => startDrag(event, { kind: 'session', id: entry.sessionId, key: project.key }),
                          onDragOver: event => overDrag(event, { kind: 'session', id: entry.sessionId, key: project.key }),
                          onDrop: event => dropOn(event, { kind: 'session', id: entry.sessionId, key: project.key }),
                          onDragEnd: () => {
                            setDragState(null)
                            setDropTarget(null)
                          },
                          onMouseEnter: event => setHoverCard({ entry, title: project.title, path: project.path, x: event.clientX, y: event.clientY }),
                          onMouseLeave: () => setHoverCard(null),
                          onContextMenu: event => {
                            event.preventDefault()
                            openMenuAt({ kind: 'session', id: entry.sessionId, title: entry.title, pinned: entry.pinned }, event)
                          },
                        },
                        entry.open ? h('span', { className: 'dsb-activeRail', 'aria-hidden': 'true' }) : null,
                        h(
                          'button',
                          { type: 'button', className: 'dsb-rowMain', title: entry.title, onClick: () => openSession(entry.sessionId) },
                          h('span', { className: 'dsb-dot', 'data-tone': entry.tone, 'aria-hidden': 'true' }),
                          draft !== null && draft.kind === 'session' && draft.id === entry.sessionId
                            ? renameInput('session', entry.sessionId, draft.value)
                            : h('span', { className: 'dsb-rowTitle' }, entry.title),
                          entry.pinned === true
                            ? h('span', { className: 'dsb-pinMark', title: tr('actUnpin'), 'aria-hidden': 'true' }, h(PinGlyph))
                            : null,
                          h(
                            'span',
                            { className: 'dsb-rowState', 'data-tone': entry.tone },
                            entry.state === 'finished' ? relativeTime(entry.updatedAt, tr, now) : entry.label,
                          ),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsb-moreBtn',
                            title: tr('moreLabel'),
                            'aria-label': tr('moreLabel'),
                            onClick: event => openMenuAt({ kind: 'session', id: entry.sessionId, title: entry.title, pinned: entry.pinned }, event),
                          },
                          '⋯',
                        ),
                      ),
                    ),
                    ...project.archivedSessions.map(entry =>
                      h(
                        'div',
                        { className: 'dsb-row', key: entry.sessionId, 'data-archived': 'true' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsb-rowMain',
                            title: tr('actOpenArchived'),
                            'aria-label': tr('actOpenArchived'),
                            onClick: event => {
                              setRestoring({ ...entry, spot: dialogSpot(event) })
                            },
                          },
                          h('span', { className: 'dsb-dot', 'data-tone': 'finished', 'aria-hidden': 'true' }),
                          h('span', { className: 'dsb-rowTitle' }, entry.title),
                          h('span', { className: 'dsb-rowState' }, relativeTime(entry.updatedAt, tr, now)),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsb-moreBtn',
                            title: tr('moreLabel'),
                            'aria-label': tr('moreLabel'),
                            onClick: event => openMenuAt({ kind: 'session', id: entry.sessionId, title: entry.title, archived: true }, event),
                          },
                          '⋯',
                        ),
                      ),
                    ),
                    project.archivedRemaining > 0
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsb-moreChats',
                            onClick: () =>
                              setArchivedCounts({
                                ...archivedCounts,
                                [project.key]: (archivedCounts[project.key] === undefined ? 5 : archivedCounts[project.key]) + 5,
                              }),
                          },
                          tr('showMore', { count: Math.min(5, project.archivedRemaining) }),
                        )
                      : null,
                  ]
                : null,
              project.expanded && project.remaining > 0
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsb-moreChats',
                      onClick: () =>
                        setShownCounts({
                          ...shownCounts,
                          [project.key]: (shownCounts[project.key] === undefined ? 5 : shownCounts[project.key]) + 5,
                        }),
                    },
                    tr('showMore', { count: Math.min(5, project.remaining) }),
                  )
                : null,
            ),
          ),
        ),
        failure === '' ? null : h('p', { className: 'dsb-browserError' }, failure),
      )
    }

    /**
     * Keep one crashed render inside the panel instead of letting the slot
     * abdicate to the native browser.
     * @param Component - panel component to protect.
     * @returns the guarded component, or the input when classes are unavailable.
     */
    function withPanelBoundary(Component) {
      if (typeof React.Component !== 'function') return Component
      class PanelBoundary extends React.Component {
        constructor(props) {
          super(props)
          this.state = { error: null }
        }

        static getDerivedStateFromError(error) {
          return { error: error }
        }

        componentDidCatch(error) {
          console.error('[projects-board] panel crashed', error)
        }

        render() {
          if (this.state.error !== null) {
            const message = this.state.error !== undefined && this.state.error !== null && this.state.error.message !== undefined
              ? String(this.state.error.message)
              : String(this.state.error)
            return h(
              'div',
              { className: 'dsb-crash' },
              h('div', { className: 'dsb-crashTitle' }, 'Panel unavailable'),
              h('div', { className: 'dsb-crashText' }, message),
            )
          }
          return this.props.children
        }
      }
      return function PanelOccupant(props) {
        return h(PanelBoundary, null, h(Component, props))
      }
    }

    /** Guarded occupant of the workspaces slot. */
    const PanelOccupant = withPanelBoundary(WorkspaceBrowser)

    /* ------------------------------------------------------------------ *
     * Compact sidebar-foot widget
     * ------------------------------------------------------------------ */

    /**
     * Chevron glyph for the expandable project rows.
     * @param props - `open` state.
     * @returns the icon element.
     */
    function Chevron(props) {
      return h(
        'svg',
        {
          width: 10,
          height: 10,
          viewBox: '0 0 10 10',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          className: 'dsb-chevron',
          'data-open': props.open ? 'true' : 'false',
        },
        h('path', {
          d: 'M3.5 1.5L7 5l-3.5 3.5',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * Sort glyph for the compact header control.
     * @returns the icon element.
     */
    function SortIcon() {
      return h(
        'svg',
        { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M3.6 2.2v7.6M1.6 7.8l2 2 2-2M8.4 9.8V2.2M6.4 4.2l2-2 2 2',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * Expand-all / collapse-all glyph for the compact header.
     * @param props - `allExpanded`: whether every project is currently expanded.
     * @returns the icon element.
     */
    function ExpandAllIcon(props) {
      const allExpanded = props.allExpanded === true
      const first = allExpanded ? 'M2.5 3.4L6 6.9l3.5-3.5' : 'M2.5 8.6L6 5.1l3.5 3.5'
      const second = allExpanded ? 'M2.5 6.9L6 10.4l3.5-3.5' : 'M2.5 5.1L6 1.6l3.5 3.5'
      return h(
        'svg',
        {
          width: 12,
          height: 12,
          viewBox: '0 0 12 12',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          className: 'dsb-expandAllIcon',
          'data-all-expanded': allExpanded ? 'true' : 'false',
        },
        h('path', {
          d: first,
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: second,
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * Check glyph for the inline approval action.
     * @returns the icon element.
     */
    function CheckIcon() {
      return h(
        'svg',
        { width: 10, height: 10, viewBox: '0 0 10 10', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M2 5.2L4.1 7.3 8 3',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * Reject glyph for the inline approval action.
     * @returns the icon element.
     */
    function CloseIcon() {
      return h(
        'svg',
        { width: 10, height: 10, viewBox: '0 0 10 10', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M2.6 2.6l4.8 4.8M7.4 2.6L2.6 7.4',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
        }),
      )
    }

    /**
     * One settings row: title, hint and the control on the right.
     * @param props - row props.
     * @returns the row element.
     */
    function ProjectsSettingsRow(props) {
      return h(
        'div',
        { className: 'pws-row' },
        h(
          'div',
          { className: 'pws-text' },
          h('span', { className: 'pws-title' }, props.title),
          props.hint === undefined ? null : h('span', { className: 'pws-hint' }, props.hint),
        ),
        h('div', { className: 'pws-control' }, props.children),
      )
    }

    /**
     * On/off switch following the host switch pattern.
     * @param props - switch props.
     * @returns the switch element.
     */
    function ProjectsSettingsSwitch(props) {
      const { checked, label, onChange } = props
      return h(
        'button',
        {
          type: 'button',
          className: 'pws-switch',
          role: 'switch',
          'aria-checked': checked ? 'true' : 'false',
          'aria-label': label,
          title: label,
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'pws-knob', 'aria-hidden': 'true' }),
      )
    }

    /**
     * Segmented choice: one option pressed at a time.
     * @param props - segment props.
     * @returns the segmented control.
     */
    function ProjectsSettingsSegments(props) {
      const { value, options, label, onChange } = props
      return h(
        'div',
        { className: 'pws-seg', role: 'group', 'aria-label': label },
        options.map(option =>
          h(
            'button',
            {
              key: String(option.value),
              type: 'button',
              className: 'pws-segItem',
              'aria-pressed': value === option.value ? 'true' : 'false',
              onClick: () => onChange(option.value),
            },
            option.label,
          ),
        ),
      )
    }

    /**
     * Navigation glyph of the projects settings section.
     * @param props - slot props (`size`).
     * @returns the icon element.
     */
    function ProjectsSettingsIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('rect', { x: 1.4, y: 1.4, width: 5.6, height: 5.6, rx: 1.3, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 9, y: 1.4, width: 5.6, height: 5.6, rx: 1.3, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 1.4, y: 9, width: 5.6, height: 5.6, rx: 1.3, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', {
          d: 'M9.7 12.1l1.5 1.5 2.7-3',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    /**
     * The projects section of the harness Settings dialog.
     * @param props - injected stores and translator.
     * @returns the section element.
     */
    function ProjectsSettingsSection(props) {
      const { tr } = props
      const sortMode = useSnapshot(props.sort)
      const visible = useSnapshot(props.visible)
      const prefs = useSnapshot(props.prefs)
      const setVisible = (tone, next) => props.visible.set({ ...visible, [tone]: next })
      const update = patch => props.prefs.update(patch)
      return h(
        'div',
        { className: 'pws' },
        h('style', { 'data-projects-board-settings': '' }, SETTINGS_CSS),
        h('h2', { className: 'pws-heading' }, tr('settings.title'), h('span', { className: 'pws-version' }, PLUGIN_VERSION)),
        h('p', { className: 'pws-sub' }, tr('settings.subtitle')),
        h('p', { className: 'pws-note' }, tr('settings.local')),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.sort'), hint: tr('settings.sortHint') },
          h(ProjectsSettingsSegments, {
            label: tr('settings.sort'),
            value: sortMode,
            options: SORTS.map(id => ({ value: id, label: tr(SORT_LABEL_KEYS[id]) })),
            onChange: next => props.sort.set(next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.counts'), hint: tr('settings.countsHint') },
          h(ProjectsSettingsSegments, {
            label: tr('settings.counts'),
            value: prefs.countMode,
            options: COUNT_MODES.map(id => ({ value: id, label: tr('settings.counts.' + id) })),
            onChange: next => update({ countMode: next }),
          }),
        ),
        h('h3', { className: 'pws-groupTitle' }, tr('settings.statuses')),
        h('p', { className: 'pws-groupHint' }, tr('settings.statusesHint')),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.attention') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.attention'),
            checked: visible.attention !== false,
            onChange: next => setVisible('attention', next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.running') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.running'),
            checked: visible.running !== false,
            onChange: next => setVisible('running', next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.unread') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.unread'),
            checked: visible.unread !== false,
            onChange: next => setVisible('unread', next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.error') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.error'),
            checked: visible.error !== false,
            onChange: next => setVisible('error', next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.finished') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.finished'),
            checked: visible.finished !== false,
            onChange: next => setVisible('finished', next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.autoExpandAttention'), hint: tr('settings.autoExpandHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.autoExpandAttention'),
            checked: prefs.autoExpandAttention !== false,
            onChange: next => update({ autoExpandAttention: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.autoExpandUnread') },          h(ProjectsSettingsSwitch, {
            label: tr('settings.autoExpandUnread'),
            checked: prefs.autoExpandUnread !== false,
            onChange: next => update({ autoExpandUnread: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.accordion'), hint: tr('settings.accordionHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.accordion'),
            checked: prefs.accordion !== false,
            onChange: next => update({ accordion: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.unreadBadge'), hint: tr('settings.unreadBadgeHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.unreadBadge'),
            checked: prefs.showUnreadBadge !== false,
            onChange: next => update({ showUnreadBadge: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.inlineApprovals'), hint: tr('settings.inlineApprovalsHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.inlineApprovals'),
            checked: prefs.inlineApprovals !== false,
            onChange: next => update({ inlineApprovals: next }),
          }),
        ),
        h('h3', { className: 'pws-groupTitle' }, tr('settings.menu')),
        h('p', { className: 'pws-groupHint' }, tr('settings.menuHint')),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.menuMarks'), hint: tr('settings.menuMarksHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.menuMarks'),
            checked: prefs.menuMarks !== false,
            onChange: next => update({ menuMarks: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.menuApprovals'), hint: tr('settings.menuApprovalsHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.menuApprovals'),
            checked: prefs.menuApprovals !== false,
            onChange: next => update({ menuApprovals: next }),
          }),
        ),
        h(
          'div',
          { className: 'pws-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'pws-reset',
              onClick: () => {
                props.sort.set('state')
                props.visible.reset()
                props.prefs.reset()
                props.collapsed.set(false)
              },
            },
            tr('settings.reset'),
          ),
        ),
      )
    }

    /**
     * Settings section of the workspaces panel: its own list, filters and look.
     * @param props - injected stores and translator.
     * @returns the section element.
     */
    function PanelSettingsSection(props) {
      const { tr } = props
      const sortMode = useSnapshot(props.sort)
      const visible = useSnapshot(props.visible)
      const prefs = useSnapshot(props.prefs)
      const slotReport = useSnapshot(props.slotReport ?? REPORT_FALLBACK)
      const slotText =
        slotReport === null || slotReport === undefined
          ? ''
          : slotReport.error !== undefined
            ? tr('slotError', { message: String(slotReport.error) })
            : slotReport.active === true
              ? tr('slotActive')
              : tr('slotBlocked', {
                  count: String(slotReport.count ?? 0),
                  priority: String(slotReport.firstPriority ?? '—'),
                  position: String((slotReport.position ?? -1) + 1),
                })
      const update = patch => props.prefs.update(patch)
      return h(
        'div',
        { className: 'pws' },
        h('style', { 'data-projects-board-panel-settings': '' }, SETTINGS_CSS),
        h('h2', { className: 'pws-heading' }, tr('panelSettings.title'), h('span', { className: 'pws-version' }, PLUGIN_VERSION)),
        h('p', { className: 'pws-sub' }, tr('panelSettings.subtitle')),
        h('p', { className: 'pws-note' }, tr('settings.local')),
        h(
          ProjectsSettingsRow,
          { title: tr('panelSettings.own'), hint: tr('panelSettings.ownHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('panelSettings.own'),
            checked: prefs.ownBrowser === true,
            onChange: next => update({ ownBrowser: next }),
          }),
        ),
        slotText === '' ? null : h('p', { className: 'pws-note pws-slotNote' }, slotText),
        h(
          ProjectsSettingsRow,
          { title: tr('panelSettings.archived'), hint: tr('panelSettings.archivedHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('panelSettings.archived'),
            checked: prefs.showArchived === true,
            onChange: next => update({ showArchived: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.autoExpandAttention') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.autoExpandAttention'),
            checked: prefs.autoExpandAttention !== false,
            onChange: next => update({ autoExpandAttention: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.autoExpandUnread') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.autoExpandUnread'),
            checked: prefs.autoExpandUnread !== false,
            onChange: next => update({ autoExpandUnread: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.inlineApprovals'), hint: tr('settings.inlineApprovalsHint') },
          h(ProjectsSettingsSwitch, {
            label: tr('settings.inlineApprovals'),
            checked: prefs.inlineApprovals !== false,
            onChange: next => update({ inlineApprovals: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('panelSettings.density'), hint: tr('panelSettings.densityHint') },
          h(ProjectsSettingsSegments, {
            label: tr('panelSettings.density'),
            value: prefs.density === 'compact' ? 'compact' : 'normal',
            options: [
              { value: 'normal', label: tr('densityNormal') },
              { value: 'compact', label: tr('densityCompact') },
            ],
            onChange: next => update({ density: next }),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('sortLabel'), hint: tr('settings.sortHint') },
          h(ProjectsSettingsSegments, {
            label: tr('sortLabel'),
            value: sortMode,
            options: SORTS.map(id => ({ value: id, label: tr(SORT_LABEL_KEYS[id]) })),
            onChange: next => props.sort.set(next),
          }),
        ),
        h(
          ProjectsSettingsRow,
          { title: tr('settings.counts'), hint: tr('settings.countsHint') },
          h(ProjectsSettingsSegments, {
            label: tr('settings.counts'),
            value: prefs.countMode,
            options: COUNT_MODES.map(id => ({ value: id, label: tr('settings.counts.' + id) })),
            onChange: next => update({ countMode: next }),
          }),
        ),
        h('h3', { className: 'pws-groupTitle' }, tr('filterTitle')),
        h('p', { className: 'pws-groupHint' }, tr('settings.statusesHint')),
        BROWSER_TONES.map(tone =>
          h(
            ProjectsSettingsRow,
            { key: tone, title: tr(BROWSER_TONE_KEYS[tone]) },
            h(ProjectsSettingsSwitch, {
              label: tr(BROWSER_TONE_KEYS[tone]),
              checked: visible[tone] !== false,
              onChange: next => props.visible.set({ ...visible, [tone]: next }),
            }),
          ),
        ),
        h(
          'div',
          { className: 'pws-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'pws-reset',
              onClick: () => {
                props.sort.set('state')
                props.visible.reset()
                update({ showArchived: false, expanded: {} })
              },
            },
            tr('panelSettings.reset'),
          ),
        ),
      )
    }

    /**
     * Navigation glyph of the workspaces-panel settings section.
     * @param props - slot props (`size`).
     * @returns the icon element.
     */
    function PanelSettingsIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('rect', { x: 1.6, y: 2, width: 12.8, height: 12, rx: 2.2, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', {
          d: 'M4.6 5.8h6.8M4.6 8.2h6.8M4.6 10.6h4',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
      )
    }

    /**
     * Always-visible compact project list with filters and expandable chats.
     * @param props - slot props (`wide`) plus the registration's injected props.
     * @returns the widget element, or null when it should stay hidden.
     */
    function ProjectsFooter(props) {
      const { board, tr, wide } = props
      const snapshot = useSnapshot(board)
      const statuses = useStatuses(props)
      const now = useNow()
      const sortMode = useSnapshot(props.sort)
      const visible = useSnapshot(props.visible)
      const collapsed = useSnapshot(props.collapsed)
      const prefs = useSnapshot(props.prefs)
      const view = React.useMemo(
        () => deriveBoard(snapshot, statuses, tr, sortMode, visible),
        [snapshot, statuses, tr, sortMode, visible],
      )
      const [overrides, setOverrides] = React.useState(() => ({}))
      const [activeKey, setActiveKey] = React.useState(undefined)
      const [answeringApproval, setAnsweringApproval] = React.useState(undefined)
      const [approvalError, setApprovalError] = React.useState('')
      const [sortMenuOpen, setSortMenuOpen] = React.useState(false)
      const sortWrapRef = React.useRef(null)

      React.useEffect(() => {
        if (!sortMenuOpen || typeof document === 'undefined') return undefined
        const onPointer = event => {
          const wrap = sortWrapRef.current
          if (wrap !== null && event.target instanceof Node && wrap.contains(event.target)) return
          setSortMenuOpen(false)
        }
        const onKey = event => {
          if (event.key === 'Escape') setSortMenuOpen(false)
        }
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onPointer)
          document.removeEventListener('keydown', onKey)
        }
      }, [sortMenuOpen])

      if (!wide) return null
      if (view.totalProjectCount === 0) return null

      const projects = view.projects
      const approvals = projects.flatMap(project =>
        project.sessions
          .filter(
            entry =>
              entry.pending === 'approval' &&
              entry.pendingInteraction &&
              entry.pendingInteraction.answerable !== false &&
              typeof entry.pendingInteraction.answer === 'function',
          )
          .map(entry => ({ project, entry })),
      )
      const firstApproval = approvals[0]
      const firstApprovalKey = firstApproval === undefined ? undefined : firstApproval.entry.pendingInteraction.key ?? firstApproval.entry.sessionId
      const approvalProject = firstApproval === undefined ? '' : firstApproval.project.title
      const approvalChat = firstApproval === undefined ? '' : firstApproval.entry.title
      const approvalTool = firstApproval === undefined ? '' : firstApproval.entry.pendingInteraction.toolName
      const approvalDetail = [approvalChat, approvalTool].filter(part => typeof part === 'string' && part !== '').join(' · ')
      const approvalTooltip = [approvalProject, approvalChat, approvalTool].filter(part => typeof part === 'string' && part !== '').join(' — ')
      const answerApproval = async (item, outcome) => {
        const interaction = item.entry.pendingInteraction
        if (interaction === undefined || typeof interaction.answer !== 'function' || interaction.answerable === false) return
        setAnsweringApproval(interaction.key ?? item.entry.sessionId)
        setApprovalError('')
        try {
          await interaction.answer(outcome)
        } catch (error) {
          console.error('[projects-board] answer approval', error)
          setApprovalError(tr('approvalFailed'))
        } finally {
          setAnsweringApproval(undefined)
        }
      }
      const allVisible = visible.attention && visible.running && visible.unread && visible.error && visible.finished
      const activeVisibleKey =
        activeKey !== undefined && projects.some(project => project.key === activeKey) ? activeKey : undefined
      const open = sessionId => {
        try {
          props.openSession(sessionId)
        } catch (error) {
          console.error('[projects-board] open chat', error)
        }
      }
      const isExpanded = project => {
        const override = overrides[project.key]
        if (override !== undefined) return override
        if (project.failed.length > 0) return true
        if (prefs.autoExpandAttention && project.attention.length > 0) return true
        if (prefs.autoExpandUnread && project.unread.length > 0) return true
        if (activeVisibleKey !== undefined) {
          if (prefs.accordion) return project.key === activeVisibleKey
          if (project.key === activeVisibleKey) return true
        }
        return false
      }
      const toggleCollapsed = () => props.collapsed.toggle()
      const toggle = project => {
        setOverrides(previous => ({ ...previous, [project.key]: !isExpanded(project) }))
      }
      const clearManualCollapse = key => {
        setOverrides(previous => {
          if (previous[key] !== false) return previous
          const next = { ...previous }
          delete next[key]
          return next
        })
      }
      const jump = project => {
        if (project.newest === undefined) return
        setActiveKey(project.key)
        if (prefs.accordion === false) {
          setOverrides(previous => ({ ...previous, [project.key]: true }))
        } else {
          clearManualCollapse(project.key)
        }
        open(project.newest.sessionId)
      }
      const openChat = (project, sessionId) => {
        setActiveKey(project.key)
        if (prefs.accordion === false) {
          setOverrides(previous => ({ ...previous, [project.key]: true }))
        }
        open(sessionId)
      }

      const allExpanded = projects.length > 0 && projects.every(project => isExpanded(project))
      const toggleAll = () => {
        const next = !allExpanded
        setOverrides(previous => {
          const updated = { ...previous }
          for (const project of projects) updated[project.key] = next
          return updated
        })
      }

      const toggleStatus = tone => {
        props.visible.toggle(tone)
        if (collapsed) props.collapsed.set(false)
      }

      const countOf = tone => (prefs.countMode === 'chats' ? view.totals.chats[tone] : view.totals[tone])
      const tipFor = tone => tr((prefs.countMode === 'chats' ? TIP_CHAT_KEYS : TIP_KEYS)[tone], { count: countOf(tone) })

      const chip = (tone, count, label, tip) => {
        const action = tr(visible[tone] ? 'hideStatus' : 'showStatus', { status: label })
        return h(
          'button',
          {
            type: 'button',
            className: 'dsb-chip',
            'data-tone': tone,
            'data-visible': visible[tone] ? 'true' : 'false',
            'aria-pressed': visible[tone] ? 'true' : 'false',
            'aria-label': action + ' — ' + tip,
            title: action + ' — ' + tip,
            onClick: () => toggleStatus(tone),
          },
          h('span', { className: 'dsb-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
          h('span', { className: 'dsb-chipCount' }, String(count)),
          h('span', { className: 'dsb-chipLabel' }, label),
        )
      }

      return h(
        'div',
        { className: 'dsb-foot', 'data-collapsed': collapsed ? 'true' : 'false' },
        h(StyleSheet),
        h(
          'div',
          { className: 'dsb-footHead' },
          h(
            'button',
            {
              type: 'button',
              className: 'dsb-footTitle',
              'aria-expanded': collapsed ? 'false' : 'true',
              title: collapsed ? tr('expandWidget') : tr('collapseWidget'),
              onClick: toggleCollapsed,
            },
            h(Chevron, { open: !collapsed }),
            h('span', { className: 'dsb-footTitleText' }, tr('panel')),
            approvals.length === 0
              ? null
              : h('span', { className: 'dsb-approvalDot', title: tr('approvalNeededGeneric'), 'aria-hidden': 'true' }),
          ),
          collapsed
            ? null
            : h(
                'span',
                { className: 'dsb-footSortWrap', ref: sortWrapRef },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsb-footSort',
                    title: tr('sortHint', { mode: tr(SORT_LABEL_KEYS[sortMode]) }),
                    'aria-label': tr('sortLabel'),
                    'aria-haspopup': 'menu',
                    'aria-expanded': sortMenuOpen ? 'true' : 'false',
                    onClick: () => setSortMenuOpen(current => !current),
                  },
                  h(SortIcon),
                ),
                sortMenuOpen
                  ? h(
                      'div',
                      { className: 'dsb-menu', role: 'menu', 'aria-label': tr('sortLabel') },
                      SORTS.map(id =>
                        h(
                          'button',
                          {
                            key: id,
                            type: 'button',
                            role: 'menuitemradio',
                            className: 'dsb-menuItem',
                            'aria-checked': sortMode === id ? 'true' : 'false',
                            onClick: () => {
                              props.sort.set(id)
                              setSortMenuOpen(false)
                            },
                          },
                          h('span', { className: 'dsb-menuCheck', 'aria-hidden': 'true' }, sortMode === id ? h(CheckIcon) : null),
                          h('span', { className: 'dsb-menuLabel' }, tr(SORT_LABEL_KEYS[id])),
                        ),
                      ),
                    )
                  : null,
              ),
          countOf('attention') > 0 ? chip('attention', countOf('attention'), tr('chipAttention'), tipFor('attention')) : null,
          countOf('running') > 0 ? chip('running', countOf('running'), tr('chipRunning'), tipFor('running')) : null,
          countOf('unread') > 0 ? chip('unread', countOf('unread'), tr('chipUnread'), tipFor('unread')) : null,
          countOf('error') > 0 ? chip('error', countOf('error'), tr('chipError'), tipFor('error')) : null,
          countOf('finished') > 0 ? chip('finished', countOf('finished'), tr('chipFinished'), tipFor('finished')) : null,
          collapsed ? null : h('span', { className: 'dsb-footGap', 'aria-hidden': 'true' }),
          collapsed
            ? null
            : h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-footAll',
                  'data-active': allVisible ? 'true' : 'false',
                  title: tr('showAllStatuses'),
                  onClick: () => props.visible.reset(),
                },
                tr('chipAll'),
              ),
          collapsed || projects.length === 0
            ? null
            : h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-footExpandAll',
                  'aria-pressed': allExpanded ? 'true' : 'false',
                  'aria-label': allExpanded ? tr('collapseAll') : tr('expandAll'),
                  title: allExpanded ? tr('collapseAll') : tr('expandAll'),
                  onClick: toggleAll,
                },
                h(ExpandAllIcon, { allExpanded }),
              ),
        ),
        collapsed || prefs.inlineApprovals === false || firstApproval === undefined
          ? null
          : h(
              'div',
              { className: 'dsb-approval' },
              h(
                'div',
                { className: 'dsb-approvalTexts', title: approvalTooltip },
                h(
                  'span',
                  { className: 'dsb-approvalText' },
                  approvalProject === ''
                    ? tr('approvalNeededGeneric')
                    : tr('approvalNeededProject', { project: approvalProject }),
                ),
                approvalDetail === '' ? null : h('span', { className: 'dsb-approvalSub' }, approvalDetail),
              ),
              approvals.length > 1
                ? h('span', { className: 'dsb-approvalMore' }, tr('approvalMore', { count: approvals.length - 1 }))
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-approvalAllow',
                  'aria-label': tr('approvalAllow'),
                  title: tr('approvalAllow'),
                  disabled: answeringApproval === firstApprovalKey,
                  onClick: () => answerApproval(firstApproval, 'allowed-once'),
                },
                h(CheckIcon),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsb-approvalReject',
                  'aria-label': tr('approvalReject'),
                  title: tr('approvalReject'),
                  disabled: answeringApproval === firstApprovalKey,
                  onClick: () => answerApproval(firstApproval, 'rejected'),
                },
                h(CloseIcon),
              ),
            ),
        approvalError === '' ? null : h('p', { className: 'dsb-approvalError' }, approvalError),
        collapsed
          ? null
          : h(
              'div',
              { className: 'dsb-footList' },
          projects.length === 0
            ? h('p', { className: 'dsb-empty' }, tr('emptyStatuses'))
            : projects.map(project => {
                const expanded = isExpanded(project)
                return h(
                  'div',
                  { className: 'dsb-project', key: project.key, 'data-active': project.active ? 'true' : 'false', 'data-unread': project.unread.length > 0 ? 'true' : 'false', 'data-error': project.failed.length > 0 ? 'true' : 'false' },
                  h(
                    'div',
                    { className: 'dsb-projectHead' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsb-projectChevron',
                        'aria-expanded': expanded ? 'true' : 'false',
                        'aria-label': expanded
                          ? tr('collapseProject', { project: project.title })
                          : tr('expandProject', { project: project.title }),
                        title: expanded
                          ? tr('collapseProject', { project: project.title })
                          : tr('expandProject', { project: project.title }),
                        onClick: () => toggle(project),
                      },
                      h(Chevron, { open: expanded }),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsb-projectOpen',
                        title: tr('openNewestChat', { project: project.title }),
                        'aria-label': tr('openNewestChat', { project: project.title }),
                        onClick: () => jump(project),
                      },
                      h('span', { className: 'dsb-dot', 'data-tone': STATE_TONE[['attention', 'running', 'error', 'unread', 'finished'][project.rank]], 'aria-hidden': 'true' }),
                      h('span', { className: 'dsb-projectName' }, project.title),
                      h(
                        'span',
                        { className: 'dsb-counts' },
                        project.attention.length === 0
                          ? null
                          : h(
                              'span',
                              { className: 'dsb-count', 'data-tone': 'attention', title: tr('tipAttentionChats', { count: project.attention.length }) },
                              String(project.attention.length),
                            ),
                        project.running.length === 0
                          ? null
                          : h(
                              'span',
                              { className: 'dsb-count', 'data-tone': 'running', title: tr('tipRunningChats', { count: project.running.length }) },
                              String(project.running.length),
                            ),
                        project.failed.length === 0
                          ? null
                          : h(
                              'span',
                              { className: 'dsb-count', 'data-tone': 'error', title: tr('tipErrorChats', { count: project.failed.length }) },
                              String(project.failed.length),
                            ),
                        project.unread.length === 0 || prefs.showUnreadBadge === false
                          ? null
                          : h(
                              'span',
                              { className: 'dsb-count', 'data-tone': 'unread', title: tr('tipUnreadChats', { count: project.unread.length }) },
                              String(project.unread.length),
                            ),
                        project.finished.length === 0
                          ? null
                          : h(
                              'span',
                              { className: 'dsb-count', 'data-tone': 'finished', title: tr('tipFinishedChats', { count: project.finished.length }) },
                              String(project.finished.length),
                            ),
                      ),
                    ),
                  ),
                  expanded
                    ? h(
                        'div',
                        { className: 'dsb-chats' },
                        project.sessions.map(entry =>
                          h(ChatRow, {
                            key: entry.sessionId,
                            entry,
                            tr,
                            now,
                            onOpen: sessionId => openChat(project, sessionId),
                            compact: true,
                          }),
                        ),
                      )
                    : null,
                )
              }),
        ),
      )
    }

    /* ------------------------------------------------------------------ *
     * Styles and icons
     * ------------------------------------------------------------------ */

    const CSS = `
.dsb-page{box-sizing:border-box;height:100%;overflow:auto;padding:28px clamp(24px,4vw,48px) 72px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);}
[data-platform='darwin'] .dsb-page{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}
.dsb-inner{display:flex;flex-direction:column;gap:26px;max-width:960px;margin:0 auto;}
.dsb-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px 20px;}
.dsb-headMain{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1 1 420px;}
.dsb-title{margin:0;font-size:20px;font-weight:500;line-height:28px;}
.dsb-sub{margin:0;max-width:720px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;}
.dsb-sortField{display:inline-flex;align-items:center;gap:6px;flex:none;margin-top:3px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsb-sortLabel{white-space:nowrap;}
.dsb-sort{box-sizing:border-box;height:28px;border:.5px solid var(--dsw-alias-border-l3);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;padding:0 6px;cursor:pointer;}
.dsb-sort:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-summary{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:20px;}
.dsb-tally{display:inline-flex;align-items:center;gap:7px;}
.dsb-dot{display:inline-block;width:8px;height:8px;border-radius:999px;background:var(--dsw-alias-state-idle-primary);flex:none;}
.dsb-dot[data-tone='finished']{background:var(--dsw-alias-state-idle-primary);}
.dsb-dot[data-tone='running']{background:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);animation:dsb-pulse 1.9s ease-in-out infinite;}
.dsb-dot[data-tone='attention']{background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 18%,transparent);}
.dsb-dot[data-tone='unread']{background:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-success-primary) 18%,transparent);}
.dsb-dot[data-tone='error']{background:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary) 18%,transparent);}
@keyframes dsb-pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.dsb-dot[data-tone='running']{animation:none;}}
.dsb-section{display:flex;flex-direction:column;gap:10px;}
.dsb-sectionHead{display:flex;align-items:center;gap:8px;}
.dsb-sectionTitle{margin:0;font-size:14px;font-weight:500;line-height:22px;}
.dsb-sectionCount{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;}
.dsb-groups{display:flex;flex-direction:column;gap:12px;}
.dsb-group{border:.5px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;}
.dsb-group[data-active='true']{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));}
.dsb-group[data-active='true'] .dsb-groupHead{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);}
.dsb-here{flex:none;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent);color:var(--dsw-alias-brand-primary);font-size:10.5px;line-height:16px;padding:0 7px;white-space:nowrap;}
.dsb-groupHead{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:.5px solid var(--dsw-alias-border-l2);}
.dsb-groupMain{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}
.dsb-groupTitle{font-size:13px;font-weight:500;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-groupPath{color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:16px;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-groupAction{flex:none;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;padding:4px 10px;cursor:pointer;}
.dsb-groupAction:active{background:var(--dsw-alias-interactive-bg-active);}
@media (hover:hover){.dsb-groupAction:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-groupAction:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-list{display:flex;flex-direction:column;}
.dsb-chat{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;background:transparent;border:0;border-top:.5px solid var(--dsw-alias-border-l2);color:inherit;font:inherit;text-align:left;padding:9px 14px;cursor:pointer;}
.dsb-chat:first-child{border-top:0;}
@media (hover:hover){.dsb-chat:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-chat:active{background:var(--dsw-alias-interactive-bg-active);}
.dsb-chat:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px;}
.dsb-chatTitle{flex:1;min-width:0;font-size:13px;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-chatState{flex:none;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;font-variant-numeric:tabular-nums;}
.dsb-chatState[data-tone='running']{color:var(--dsw-alias-state-warn-primary);}
.dsb-chatState[data-tone='attention']{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));}
.dsb-chatState[data-tone='unread']{color:var(--dsw-alias-state-success-primary);}
.dsb-chatState[data-tone='error']{color:var(--dsw-alias-state-error-primary);}
.dsb-chat[data-unread='true'] .dsb-chatTitle{font-weight:500;}
.dsb-open{flex:none;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary);font-size:10.5px;line-height:16px;padding:0 7px;white-space:nowrap;}
.dsb-empty{margin:0;padding:2px 5px;color:var(--dsw-alias-label-tertiary);font-size:12.5px;line-height:18px;}
.dsb-foot{box-sizing:border-box;width:100%;padding:6px 5px 5px;border:.5px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:2px;margin-bottom:2px;}
.dsb-footHead{display:flex;align-items:center;gap:4px;padding:1px 4px 3px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;}
.dsb-footTitle{display:inline-flex;align-items:center;gap:3px;box-sizing:border-box;border:0;border-radius:5px;background:transparent;padding:1px 3px;margin-right:2px;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;font-weight:500;line-height:18px;cursor:pointer;flex:none;}
@media (hover:hover){.dsb-footTitle:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-footTitle:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-version{flex:none;margin-right:2px;color:var(--dsw-alias-label-tertiary);font-size:9.5px;line-height:14px;font-variant-numeric:tabular-nums;}
.dsb-browser{position:relative;display:flex;flex-direction:column;gap:2px;padding:2px 5px 6px;min-height:0;}
.dsb-browserHead{display:flex;align-items:center;gap:4px;padding:1px 3px 3px;}
.dsb-browserTitle{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-weight:500;}
.dsb-browserTools{display:inline-flex;align-items:center;gap:2px;flex:none;}
.dsb-iconBtn{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0;}
@media (hover:hover){.dsb-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-iconBtn[aria-pressed='true'],.dsb-iconBtn[aria-expanded='true']{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);}
.dsb-iconBtn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-search{flex:1;min-width:0;height:22px;box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;padding:0 6px;}
.dsb-search:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-1px;}
.dsb-chips{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:0 3px 2px;}
.dsb-browserList{display:flex;flex-direction:column;gap:2px;min-height:0;overflow:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);}
.dsb-browserList > .dsb-group + .dsb-group{position:relative;margin-top:5px;}
.dsb-browserList > .dsb-group + .dsb-group::before{content:'';position:absolute;left:10px;right:10px;top:-3px;height:1px;background:var(--dsw-alias-border-l1);}
.dsb-group{position:relative;display:flex;flex-direction:column;border:.5px solid transparent;border-radius:7px;}
.dsb-group[data-tones]{padding-left:1px;}
.dsb-groupTone{position:absolute;left:0;top:3px;bottom:3px;width:3px;border-radius:3px;z-index:1;}
.dsb-collapsedDate{flex:none;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:14px;white-space:nowrap;font-variant-numeric:tabular-nums;}
.dsb-groupHead[data-drop='true'],.dsb-row[data-drop='true']{box-shadow:inset 0 2px 0 var(--dsw-alias-brand-primary);}
.dsb-groupHead[draggable='true'],.dsb-row[draggable='true']{cursor:grab;}
.dsb-groupHead[draggable='true']:active,.dsb-row[draggable='true']:active{cursor:grabbing;}
.dsb-browser[data-density='compact'] .dsb-groupHead{min-height:18px;}
.dsb-browser[data-density='compact'] .dsb-groupName{font-size:11px;line-height:14px;}
.dsb-browser[data-density='compact'] .dsb-rowMain{padding-top:1px;padding-bottom:1px;}
.dsb-browser[data-density='compact'] .dsb-rowTitle{font-size:11.5px;line-height:15px;}
.dsb-browser[data-density='compact'] .dsb-rowState{font-size:9.5px;line-height:13px;}
.dsb-browser[data-density='compact'] .dsb-moreBtn{width:16px;height:16px;}
.dsb-card{width:232px;z-index:2000;display:flex;flex-direction:column;gap:2px;padding:7px 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);box-shadow:0 12px 32px color-mix(in srgb,#000 32%,transparent);pointer-events:none;}
.dsb-cardTitle{font-size:12px;line-height:16px;font-weight:600;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-cardRow{display:flex;align-items:baseline;gap:6px;min-width:0;}
.dsb-cardKey{flex:none;min-width:54px;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px;}
.dsb-cardValue{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:10.5px;line-height:15px;font-variant-numeric:tabular-nums;}
.dsb-groupHead{display:flex;align-items:center;gap:2px;border-radius:6px;min-height:20px;}
.dsb-group[data-active='true']{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 42%,transparent);}
.dsb-groupHead[data-active='true']{background:var(--dsw-alias-bg-layer-2);box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary);}
.dsb-groupHead[data-active='true'] .dsb-groupName{font-weight:600;color:var(--dsw-alias-label-primary);}
.dsb-groupHead[data-active='true'] .dsb-fold{color:var(--dsw-alias-brand-primary);}
@media (hover:hover){.dsb-groupHead:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-fold{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:20px;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0;}
.dsb-fold:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-1px;}
.dsb-groupOpen{flex:1;min-width:0;display:flex;align-items:center;gap:5px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;padding:2px 2px 2px 0;cursor:pointer;}
.dsb-groupOpen:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px;}
.dsb-groupName{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;line-height:15px;font-weight:500;}
.dsb-row{position:relative;display:flex;align-items:center;gap:1px;border-radius:5px;}
.dsb-activeRail{position:absolute;left:12px;top:3px;bottom:3px;width:8px;box-sizing:border-box;border-left:2px solid var(--dsw-alias-brand-primary);border-top:2px solid var(--dsw-alias-brand-primary);border-bottom:2px solid var(--dsw-alias-brand-primary);border-top-left-radius:5px;border-bottom-left-radius:5px;border-top-right-radius:2px;border-bottom-right-radius:2px;}
.dsb-row[data-archived='true'] .dsb-rowTitle{color:var(--dsw-alias-label-tertiary);}
.dsb-row[data-archived='true'] .dsb-rowState{color:var(--dsw-alias-label-tertiary);}
.dsb-row[data-tone='unread'] .dsb-rowTitle{font-weight:500;}
.dsb-chipAll{font-size:10px;line-height:14px;padding:1px 5px;color:var(--dsw-alias-label-tertiary);}
.dsb-chipAll[data-active='true']{color:var(--dsw-alias-label-secondary);}
.dsb-rail{display:flex;justify-content:center;padding:2px 0;}
.dsb-railBtn{position:relative;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0;}
@media (hover:hover){.dsb-railBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-railBtn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-railBadge{position:absolute;top:1px;right:1px;min-width:14px;height:14px;border-radius:999px;background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-inverse,#fff);font-size:9px;line-height:14px;text-align:center;padding:0 3px;box-sizing:border-box;}
.dsb-addBox{position:absolute;top:26px;right:4px;left:4px;z-index:2100;display:flex;flex-direction:column;gap:5px;padding:6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);box-shadow:0 12px 32px color-mix(in srgb,#000 32%,transparent);}
.dsb-addInput{width:100%;box-sizing:border-box;height:24px;border:.5px solid var(--dsw-alias-border-l3);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;padding:0 6px;}
.dsb-addInput:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-1px;}
.dsb-addActions{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:4px;}
.dsb-actBtn{border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;padding:2px 8px;cursor:pointer;}
.dsb-actPrimary{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent);color:var(--dsw-alias-brand-primary);font-weight:500;}
.dsb-actDanger{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);color:var(--dsw-alias-state-error-primary);}
.dsb-dialogTitle{font-size:12px;line-height:17px;font-weight:500;color:var(--dsw-alias-label-primary);}
.dsb-dialogHint{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:15px;}
.dsb-pinMark{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary);}
.dsb-row[data-archived='true']{opacity:.55;}
@media (hover:hover){.dsb-actBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
@media (hover:hover){.dsb-actPrimary:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary);}}
.dsb-actBtn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-groupHead[data-drop='true'],.dsb-row[data-drop='true']{box-shadow:inset 0 2px 0 var(--dsw-alias-brand-primary);}
.dsb-groupHead[draggable='true'],.dsb-row[draggable='true']{cursor:grab;}
.dsb-groupHead[draggable='true']:active,.dsb-row[draggable='true']:active{cursor:grabbing;}
.dsb-row[data-active='true']{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent);}
.dsb-row[data-active='true'] .dsb-rowMain{padding-left:24px;}
.dsb-row[data-active='true'] .dsb-rowTitle{font-weight:600;color:var(--dsw-alias-brand-primary);}
.dsb-row[data-active='true'] .dsb-rowState{color:var(--dsw-alias-brand-primary);}
@media (hover:hover){.dsb-row:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-rowMain{flex:1;min-width:0;display:flex;align-items:center;gap:6px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;padding:4px 2px 4px 18px;cursor:pointer;}
.dsb-rowMain:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px;}
.dsb-rowMain:disabled{cursor:default;color:var(--dsw-alias-label-tertiary);}
.dsb-rowTitle{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;line-height:18px;}
.dsb-rowState{flex:none;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px;white-space:nowrap;}
.dsb-rowState[data-tone='running']{color:var(--dsw-alias-state-warn-primary);}
.dsb-rowState[data-tone='attention']{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));}
.dsb-rowState[data-tone='unread']{color:var(--dsw-alias-state-success-primary);}
.dsb-rowState[data-tone='error']{color:var(--dsw-alias-state-error-primary);}
.dsb-moreBtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0;opacity:0;}
@media (hover:hover){.dsb-row:hover .dsb-moreBtn,.dsb-row:focus-within .dsb-moreBtn,.dsb-groupHead:hover .dsb-moreBtn{opacity:1;}}
.dsb-moreBtn:focus-visible{opacity:1;outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-moreBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}
.dsb-newChat{opacity:1;color:var(--dsw-alias-label-tertiary);}
@media (hover:hover){.dsb-newChat:hover{color:var(--dsw-alias-brand-primary);}}
.dsb-menuBox{position:absolute;z-index:2000;display:flex;flex-direction:column;gap:1px;min-width:184px;max-width:250px;padding:3px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);box-shadow:0 12px 32px color-mix(in srgb,#000 32%,transparent);}
.dsb-moreChats{display:block;width:calc(100% - 22px);margin:2px 0 4px 18px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;padding:3px 4px;text-align:left;cursor:pointer;}
@media (hover:hover){.dsb-moreChats:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-moreChats:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-1px;}
.dsb-menuSeparator{height:1px;margin:3px 4px;background:var(--dsw-alias-border-l1);}
.dsb-menuBox .dsb-menuItem{color:var(--dsw-alias-label-secondary);padding:5px 8px;}
.dsb-menuBox .dsb-menuItem[aria-checked='true']{background:transparent;color:var(--dsw-alias-label-primary);font-weight:500;}
.dsb-menuBox .dsb-menuItem[aria-checked='true'] .dsb-menuCheck{color:var(--dsw-alias-brand-primary);}
.dsb-periodRow{display:flex;flex-wrap:wrap;gap:3px;padding:2px 6px 5px;}
.dsb-periodBtn{display:inline-flex;align-items:center;gap:4px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;padding:2px 7px;cursor:pointer;}
.dsb-periodBtn[data-tone] .dsb-dot{width:6px;height:6px;}
.dsb-periodBtn[aria-pressed='false']{opacity:.45;}
.dsb-periodBtn[aria-pressed='true']{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);border-color:transparent;color:var(--dsw-alias-label-primary);}
@media (hover:hover){.dsb-periodBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-periodBtn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-menuTitle{padding:6px 8px 3px;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:uppercase;letter-spacing:.04em;}
.dsb-rename{flex:1;min-width:0;height:18px;box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l3);border-radius:4px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;padding:0 4px;}
.dsb-browserError{margin:2px 3px;color:var(--dsw-alias-state-error-primary);font-size:10.5px;line-height:14px;}
.dsb-crash{display:flex;flex-direction:column;gap:4px;padding:8px;}
.dsb-crashTitle{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:16px;font-weight:600;}
.dsb-crashText{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:15px;word-break:break-word;}
.dsb-hits{display:flex;flex-direction:column;gap:1px;margin-top:4px;padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1);}
.dsb-hitsTitle{padding:0 4px 2px 18px;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:14px;text-transform:uppercase;letter-spacing:.04em;}
.dsb-hitsHint{padding:0 4px 2px 18px;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px;}
.dsb-hit{display:flex;align-items:baseline;gap:6px;width:100%;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:15px;padding:2px 4px 2px 18px;text-align:left;cursor:pointer;overflow:hidden;}
.dsb-hitText{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-hitProject{flex:none;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:9.5px;line-height:13px;}
@media (hover:hover){.dsb-hit:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-foot[data-collapsed='true']{padding:5px 5px 4px;}
.dsb-chip{display:inline-flex;align-items:center;gap:3px;box-sizing:border-box;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;padding:1px 3px;cursor:pointer;font-variant-numeric:tabular-nums;}
.dsb-chip[data-visible='false']{opacity:.4;}
@media (hover:hover){.dsb-chip[data-visible='false']:hover{opacity:.8;}}
.dsb-chip:hover{background:var(--dsw-alias-interactive-bg-hover);}
.dsb-chip:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-chip[data-tone='attention'] .dsb-chipCount{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));}
.dsb-chip[data-tone='running'] .dsb-chipCount{color:var(--dsw-alias-state-warn-primary);}
.dsb-chip[data-tone='unread'] .dsb-chipCount{color:var(--dsw-alias-state-success-primary);}
.dsb-chip[data-tone='error'] .dsb-chipCount{color:var(--dsw-alias-state-error-primary);}
.dsb-chipLabel{display:none;}
.dsb-footGap{flex:1;min-width:0;}
.dsb-footExpandAll{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0;margin-right:2px;}
@media (hover:hover){.dsb-footExpandAll:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-footExpandAll:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-footAll{border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;padding:1px 5px;cursor:pointer;}
.dsb-footAll[data-active='true']{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}
@media (hover:hover){.dsb-footAll:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-footAll:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-footList{display:flex;flex-direction:column;gap:1px;max-height:min(42vh,340px);overflow:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);}
.dsb-approval{display:flex;align-items:center;gap:5px;box-sizing:border-box;margin:2px 0 3px;padding:4px 6px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 30%,var(--dsw-alias-border-l1));border-radius:7px;background:color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 9%,transparent);font-size:11px;line-height:16px;}
.dsb-approvalTexts{flex:1;min-width:0;display:flex;flex-direction:column;gap:0;}
.dsb-approvalText{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-size:11px;line-height:15px;}
.dsb-approvalSub{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:13px;}
.dsb-approvalMore{flex:none;color:var(--dsw-alias-label-tertiary);font-size:10px;}
.dsb-approvalAllow,.dsb-approvalReject{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:5px;background:transparent;cursor:pointer;padding:0;}
.dsb-approvalAllow{color:var(--dsw-alias-state-success-primary);}
.dsb-approvalReject{color:var(--dsw-alias-state-error-primary);}
@media (hover:hover){.dsb-approvalAllow:hover,.dsb-approvalReject:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-approvalAllow:focus-visible,.dsb-approvalReject:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-approvalAllow:disabled,.dsb-approvalReject:disabled{opacity:.4;cursor:default;}
.dsb-approvalError{margin:0 1px 3px;color:var(--dsw-alias-state-error-primary);font-size:10.5px;line-height:14px;}
.dsb-approvalDot{flex:none;display:inline-block;width:6px;height:6px;border-radius:999px;background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 22%,transparent);}
.dsb-project{display:flex;flex-direction:column;}
.dsb-project[data-active='true']{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);border-radius:6px;box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary);}
.dsb-project[data-active='true'] .dsb-projectName{font-weight:500;}
.dsb-footSortWrap{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-right:2px;}
.dsb-footSort{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);padding:0;cursor:pointer;}
@media (hover:hover){.dsb-footSortWrap:hover .dsb-footSort{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsb-footSortWrap:focus-within .dsb-footSort{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
.dsb-menu{position:absolute;bottom:calc(100% + 5px);left:0;z-index:40;display:flex;flex-direction:column;gap:1px;min-width:168px;max-width:calc(100vw - 24px);padding:3px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 10px 28px color-mix(in srgb,#000 24%,transparent);}
.dsb-menuItem{display:flex;align-items:center;gap:6px;width:100%;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;padding:5px 8px;text-align:left;cursor:pointer;}
.dsb-menuItem[data-active='true'],.dsb-menuItem[aria-checked='true']{background:var(--dsw-alias-interactive-bg-hover);}
@media (hover:hover){.dsb-menuItem:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-menuItem:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}
.dsb-menuCheck{display:inline-flex;flex:none;width:14px;height:14px;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);}
.dsb-menuLabel{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dsb-projectHead{display:flex;align-items:center;gap:1px;border-radius:6px;}
@media (hover:hover){.dsb-projectHead:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-projectChevron{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:20px;background:transparent;border:0;border-radius:5px;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0;}
.dsb-projectChevron:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-1px;}
.dsb-projectOpen{display:flex;align-items:center;gap:6px;flex:1;min-width:0;background:transparent;border:0;border-radius:6px;color:inherit;font:inherit;text-align:left;padding:3px 3px 3px 2px;cursor:pointer;}
.dsb-projectOpen:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px;}
.dsb-projectName{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:17px;}
.dsb-chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .12s ease;}
.dsb-chevron[data-open='true']{transform:rotate(90deg);}
@media (prefers-reduced-motion:reduce){.dsb-chevron{transition:none;}}
.dsb-counts{display:inline-flex;align-items:center;gap:4px;flex:none;}
.dsb-count{font-size:10px;line-height:14px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:0 3px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);}
.dsb-count[data-tone='running']{color:var(--dsw-alias-state-warn-primary);}
.dsb-count[data-tone='attention']{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));}
.dsb-count[data-tone='unread']{color:var(--dsw-alias-state-success-primary);}
.dsb-count[data-tone='error']{color:var(--dsw-alias-state-error-primary);}
.dsb-chats{display:flex;flex-direction:column;margin:1px 0 3px 12px;border-left:.5px solid var(--dsw-alias-border-l2);padding-left:2px;}
.dsb-chat[data-active='true']{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);}
.dsb-chat[data-active='true'] .dsb-chatTitle{font-weight:500;}
.dsb-chatCompact{padding:2px 2px 2px 4px;border-top:0;border-radius:5px;gap:6px;}
@media (hover:hover){.dsb-chatCompact:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsb-chatCompact .dsb-chatTitle{font-size:11.5px;line-height:16px;}
.dsb-chatCompact .dsb-chatState{font-size:10.5px;line-height:14px;}
.dsb-chatCompact .dsb-open{font-size:10px;line-height:14px;padding:0 5px;}
`

    /** Settings page styles: rendered with the section, removed with it. */
    const SETTINGS_CSS = `
.pws{display:flex;flex-direction:column;color:var(--dsw-alias-label-primary);}
.pws-heading{margin:0 0 4px;font-size:16px;font-weight:500;line-height:24px;}
.pws-version{margin-left:8px;color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:400;font-variant-numeric:tabular-nums;}
.pws-sub{margin:0 0 8px;max-width:640px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:19px;}
.pws-note{margin:0 0 14px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:16px;}
.pws-slotNote{margin:6px 0 0;}
.pws-groupTitle{margin:16px 0 2px;font-size:13px;font-weight:500;line-height:19px;}
.pws-groupHint{margin:0 0 4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;}
.pws-row{display:flex;align-items:center;gap:48px;padding:12px 0;border-top:.5px solid var(--dsw-alias-border-l1);}
.pws-row:first-of-type{border-top:0;}
.pws-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}
.pws-title{font-size:13px;line-height:19px;}
.pws-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;}
.pws-control{flex:none;display:inline-flex;align-items:center;}
.pws-seg{display:inline-flex;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-layer-1);}
.pws-segItem{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;padding:3px 10px;cursor:pointer;white-space:nowrap;}
.pws-segItem+.pws-segItem{border-left:.5px solid var(--dsw-alias-border-l1);}
.pws-segItem[aria-pressed='true']{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-label-primary);}
@media (hover:hover){.pws-segItem:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.pws-segItem:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px;}
.pws-switch{position:relative;flex:none;width:34px;height:20px;padding:0;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;}
.pws-knob{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:999px;background:var(--dsw-alias-label-secondary);transition:transform .12s ease,background .12s ease;}
.pws-switch[aria-checked='true']{background:var(--dsw-alias-brand-primary);border-color:transparent;}
.pws-switch[aria-checked='true'] .pws-knob{transform:translateX(14px);background:var(--dsw-alias-bg-layer-1);}
.pws-switch:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.pws-knob{transition:none;}}
.pws-actions{margin-top:20px;padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1);}
.pws-reset{border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;padding:4px 12px;cursor:pointer;}
@media (hover:hover){.pws-reset:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.pws-reset:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px;}
`

    /** The page-local stylesheet element. @returns the style element. */
    function StyleSheet() {
      return h('style', { 'data-projects-board': '' }, CSS)
    }

    /* ------------------------------------------------------------------ *
     * Plugin
     * ------------------------------------------------------------------ */

    /** Test-only access to the components and stores; the Host ignores it. */
    let testTools = null

    return {
      inject: ['slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace'],
      __test: { footer: ProjectsFooter, tools: () => testTools },
      apply(ctx) {
        console.info('[projects-board] v' + PLUGIN_VERSION + ' applied')
        try {
          globalThis.__projectsBoardVersion = PLUGIN_VERSION
        } catch (error) {
          console.error('[projects-board] version probe', error)
        }
        const phase = (label, fn) => {
          try {
            const result = fn()
            console.info('[projects-board] phase ok: ' + label)
            return result
          } catch (error) {
            console.error('[projects-board] phase failed: ' + label, error)
            return undefined
          }
        }

        phase('locale', () => ctx.effect(() => ctx.locale.register(NS, dictionaries), 'projects-board: dictionaries'))
        const tr = ctx.locale.bind(NS)
        const board = createBoardStore(ctx, tr)
        const sort = createSortStore()
        const visible = createVisibleStore()
        const collapsed = createCollapsedStore()
        const prefs = createPrefsStore()

        phase('projections', () =>
          ctx.effect(() => {
            board.attach()
            return () => board.dispose()
          }, 'projects-board: projections'),
        )

        const navigation = {
          openSession: sessionId => ctx.uiWorkspace.openSession(sessionId),
        }
        testTools = {
          board,
          sort,
          visible,
          collapsed,
          prefs,
          tr,
          openSession: navigation.openSession,
        }

        /* ---- Native left-menu rows: error mark and inline approvals ---- */

        phase('row-trailing', () =>
          ctx.slots.inject('sidebar.session.row.trailing', () =>
            ctx.slots.register(
              {
                name: 'sidebar.session.row.trailing',
                id: 'projects-board-mark',
                order: 30,
                inject: () => ({ prefs, tr }),
              },
              SessionRowMark,
            ),
          ),
        )

        phase('row-hover', () =>
          ctx.slots.inject('sidebar.session.row.hover', () =>
            ctx.slots.register(
              {
                name: 'sidebar.session.row.hover',
                id: 'projects-board-hover',
                order: 30,
                inject: () => ({ prefs, tr }),
              },
              SessionRowHover,
            ),
          ),
        )

        /* ---- Own workspaces list: replaces the native browser while enabled ---- */

        const browserSlotReport = createReportStore()
        const readBrowserEntries = () => {
          try {
            const entries = ctx.slots.entriesOfSlot('sidebar.workspaces')
            return Array.isArray(entries) ? entries : []
          } catch (error) {
            return []
          }
        }
        const describeBrowserSlot = (before, after, active) => {
          const beforeOptions = new Set(before.map(entry => entry && entry.options))
          const ours = after.filter(entry => !beforeOptions.has(entry && entry.options))
          const first = after[0]
          const firstOptions = first !== undefined && first !== null ? first.options : undefined
          const position = ours.length === 0 ? -1 : after.indexOf(ours[0])
          return {
            count: after.length,
            position: position,
            firstPriority: firstOptions === undefined || firstOptions === null ? undefined : firstOptions.priority,
            firstOrder: firstOptions === undefined || firstOptions === null ? undefined : firstOptions.order,
            active: active === true,
          }
        }

        const workspaceActions = phase('actions', () => {
          const actions = {}
          const workspaceService = ctx.workspaces
          const sessionService = ctx.sessions
          const desktopPicker = typeof globalThis !== 'undefined' ? globalThis.__DSH_DIRECTORY_PICKER__ : undefined
          if (desktopPicker !== undefined && desktopPicker !== null && typeof desktopPicker.pick === 'function') {
            actions.pickDirectory = () => desktopPicker.pick()
          } else if (ctx.uiWorkspace !== undefined && ctx.uiWorkspace !== null && typeof ctx.uiWorkspace.pickDirectory === 'function') {
            actions.pickDirectory = () => ctx.uiWorkspace.pickDirectory()
          }
          if (workspaceService !== undefined && workspaceService !== null) {
            if (typeof workspaceService.rename === 'function') actions.renameWorkspace = (id, title) => workspaceService.rename(id, title)
            if (typeof workspaceService.insertBefore === 'function') actions.insertWorkspaceBefore = (id, beforeId) => workspaceService.insertBefore(id, beforeId)
            if (typeof workspaceService.insertSessionBefore === 'function') actions.insertSessionBefore = (workspaceId, sessionId, beforeSessionId) => workspaceService.insertSessionBefore(workspaceId, sessionId, beforeSessionId)
            if (typeof workspaceService.delete === 'function') actions.removeWorkspace = id => workspaceService.delete(id)
            if (typeof workspaceService.create === 'function') actions.createWorkspace = path => workspaceService.create({ path })
            if (typeof workspaceService.pinSession === 'function') actions.pinSession = id => workspaceService.pinSession(id)
            if (typeof workspaceService.unpinSession === 'function') actions.unpinSession = id => workspaceService.unpinSession(id)
            if (typeof workspaceService.archiveSession === 'function') actions.archiveSession = id => workspaceService.archiveSession(id)
            if (typeof workspaceService.unarchiveSession === 'function') actions.unarchiveSession = id => workspaceService.unarchiveSession(id)
          }
          if (sessionService !== undefined && sessionService !== null && typeof sessionService.rename === 'function') {
            actions.renameSession = (id, title) => sessionService.rename(id, title)
          }
          const remoteState = (() => {
            try {
              if (typeof ctx.get !== 'function') return { ok: false }
              const remote = ctx.get('remote')
              if (remote === undefined || remote === null) return { ok: false }
              const sessionApi = remote.session
              if (sessionApi === undefined || sessionApi === null || typeof sessionApi.openWorkspacePath !== 'function') return { ok: false }
              return { ok: true, sessionApi }
            } catch (error) {
              console.error('[projects-board] remote probe', error)
              return { ok: false }
            }
          })()
          if (remoteState.ok === true) {
            const sessionApi = remoteState.sessionApi
            actions.openPath = (path, action) => sessionApi.openWorkspacePath({ path, action })
          }
          return actions
        })

        const searchSessions = async (query, signal) => {
          const service = ctx.sessions
          if (service === undefined || service === null || typeof service.search !== 'function') {
            return { ok: false, message: 'search service is not available' }
          }
          try {
            const result = await service.search(query, signal)
            if (result === undefined || result === null) return { ok: false, message: 'empty search result' }
            if (result.ok !== true) {
              const failure = result.error
              const message = failure !== undefined && failure !== null && failure.message !== undefined ? String(failure.message) : 'search failed'
              return { ok: false, message }
            }
            const value = result.value === undefined || result.value === null ? {} : result.value
            return { ok: true, items: Array.isArray(value.items) ? value.items : [], hasMore: value.hasMore === true }
          } catch (error) {
            return { ok: false, message: error instanceof Error ? error.message : String(error) }
          }
        }

        phase('browser', () =>
          ctx.slots.inject('sidebar.workspaces', () => {
          let dispose
          let live = true
          const attempts = [
            { priority: -1 },
            { priority: -2 },
            { priority: -3 },
            { priority: -5 },
            { priority: -10 },
          ]
          const sync = () => {
            if (!live) return
            const wanted = prefs.getSnapshot().ownBrowser === true
            if (wanted && dispose === undefined) {
              let lastReport = null
              for (const attempt of attempts) {
                const options = {
                  name: 'sidebar.workspaces',
                  inject: () => ({
                    board,
                    prefs,
                    sort,
                    visible,
                    tr,
                    workspaceActions,
                    searchSessions,
                    openSession: sessionId => ctx.uiWorkspace.openSession(sessionId),
                    openWorkspace: workspaceId => ctx.uiWorkspace.openWorkspace(workspaceId),
                  }),
                }
                if (attempt.priority !== undefined) options.priority = attempt.priority
                if (attempt.order !== undefined) options.order = attempt.order
                try {
                  const before = readBrowserEntries()
                  const candidate = ctx.slots.register(options, PanelOccupant)
                  const after = readBrowserEntries()
                  const position = after.findIndex(entry => !before.includes(entry))
                  const active = position === 0
                  const report = describeBrowserSlot(before, after, active)
                  lastReport = report
                  if (active) {
                    dispose = candidate
                    browserSlotReport.publish(report)
                    return
                  }
                  candidate()
                } catch (error) {
                  lastReport = { error: error instanceof Error ? error.message : String(error) }
                }
              }
              browserSlotReport.publish(lastReport === null ? { error: 'slot is unavailable' } : lastReport)
            } else if (!wanted && dispose !== undefined) {
              dispose()
              dispose = undefined
              browserSlotReport.publish(null)
            }
          }
          sync()
          const off = prefs.subscribe(sync)
          return () => {
            live = false
            off()
            if (dispose !== undefined) dispose()
          }
          }),
        )

        phase('settings', () =>
          ctx.effect(
            () =>
              ctx.slots.inject('settings.section', () =>
                ctx.slots.register(
                  {
                    name: 'settings.section',
                    id: 'projects-board-panel',
                    order: 40,
                    locale: NS,
                    label: () => tr('panelSettings.nav'),
                    inject: () => ({ sort, visible, prefs, tr, slotReport: browserSlotReport }),
                  },
                  PanelSettingsSection,
                ),
              ),
            'projects-board: panel settings section',
          ),
        )

        phase('settings-icon', () =>
          ctx.effect(
            () =>
              ctx.slots.inject('settings.section.icon', () =>
                ctx.slots.register(
                  { name: 'settings.section.icon', id: 'projects-board-panel', order: 41 },
                  PanelSettingsIcon,
                ),
              ),
            'projects-board: panel settings icon',
          ),
        )
      },
    }
  },
})
