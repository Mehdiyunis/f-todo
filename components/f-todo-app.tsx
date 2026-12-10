'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AccountModal } from '@/components/account-modal';
import { AppSidebar } from '@/components/app-sidebar';
import { AuthModal } from '@/components/auth-modal';
import { BottomBar } from '@/components/ui/BottomBar';
import { Header } from '@/components/ui/Header';
import { NoteEditor } from '@/components/note-editor';
import { NotesView } from '@/components/notes-view';
import { TasksView } from '@/components/tasks-view';
import type { AppView } from '@/components/ui/SegmentedControl';
import { TodoDetailsModal } from '@/components/todo-details-modal';
import { TodoFormModal, type NewTodoInput } from '@/components/todo-form-modal';
import { useAuth } from '@/hooks/use-auth';
import { useFolders } from '@/hooks/use-folders';
import { useNotes } from '@/hooks/use-notes';
import { useTodos } from '@/hooks/use-todos';
import { BASE_FOLDERS, TRASH_FOLDER, noteInFolder } from '@/lib/folders';
import { SORT_STORAGE_KEY, getPreviousTodoDays, toDateKey, type Todo } from '@/lib/todos';

export function FTodoApp() {
  const { user, busy, submitEmailAuth, signInWithGoogle, signOut, deleteAccount } = useAuth();
  const { todos, syncError, retrySync, saveTodos, deleteTodo, clear: clearTodos } = useTodos(user?.id);
  const { notes, addNote, updateNote, deleteNote: deleteNoteRecord, restoreNote, deleteNotePermanently, clear: clearNotes } = useNotes(user?.id);
  const noteFolders = notes
    .map((note) => note.folder)
    .filter((name): name is string => Boolean(name) && !BASE_FOLDERS.includes(name as string));
  const { folders: customFolders, addFolder, clear: clearFolders } = useFolders(noteFolders);

  const [view, setView] = useState<AppView>('notes');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [folder, setFolder] = useState('All');
  const [gridView, setGridView] = useState(true);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest'>('oldest');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [authMessage, setAuthMessage] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [newTodoKind, setNewTodoKind] = useState<'once' | 'daily'>('once');
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [now, setNow] = useState(0);
  const notifiedReminders = useRef(new Set<string>());

  const todayKey = today ? toDateKey(today) : '';
  const todayTodos = useMemo(() => today ? todos.filter((todo) => todo.kind === 'daily' && todo.days.includes(today.getDay())) : [], [todos, today]);
  const onceTodos = useMemo(() => today ? todos.filter((todo) => todo.kind === 'once' && todo.createdAt.slice(0, 10) <= todayKey) : [], [todos, today, todayKey]);
  const previousDays = useMemo(() => getPreviousTodoDays(todos, today), [todos, today]);
  const currentSelectedTodo = selectedTodo ? todos.find((todo) => todo.id === selectedTodo.id) ?? null : null;
  const editingNote = notes.find((note) => note.id === editingId) ?? null;
  const visibleNotes = useMemo(
    () => notes.filter((note) => noteInFolder(note, folder)),
    [notes, folder],
  );

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const name of [...BASE_FOLDERS, ...customFolders])
      counts[name] = notes.filter((note) => noteInFolder(note, name)).length;
    return counts;
  }, [notes, customFolders]);

  useEffect(() => {
    setToday(new Date());
    setSidebarOpen(window.innerWidth >= 768);
    if ('Notification' in window) setNotificationsEnabled(Notification.permission === 'granted');
    try {
      const stored = window.localStorage.getItem(SORT_STORAGE_KEY);
      if (stored === 'oldest' || stored === 'newest') setSortOrder(stored);
    } catch {
      // Storage may be unavailable; keep the default order.
    }
  }, []);

  // Sidebar yalnız mobil overlay-də seçimdən sonra bağlanır; masaüstündə açıq qalır.
  function closeSidebarOnMobile() {
    if (window.matchMedia('(max-width: 767px)').matches) setSidebarOpen(false);
  }

  function toggleSortOrder() {
    setSortOrder((current) => {
      const next = current === 'oldest' ? 'newest' : 'oldest';
      try {
        window.localStorage.setItem(SORT_STORAGE_KEY, next);
      } catch {
        // Storage may be unavailable; the in-memory choice still applies.
      }
      return next;
    });
  }

  useEffect(() => {
    const callbackParams = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
    const callbackError = callbackParams.get('error_description') ?? callbackParams.get('error');
    if (!callbackError) return;

    setAuthMode('signup');
    setAuthMessage(callbackError);
    setAuthOpen(true);
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!notificationsEnabled || !('Notification' in window)) return;
    const currentTime = new Date();
    for (const todo of todos) {
      if (todo.kind !== 'daily' || !todo.time || !todo.days.includes(currentTime.getDay())) continue;
      const [hour, minute] = todo.time.split(':').map(Number);
      const isDue = currentTime.getHours() === hour && currentTime.getMinutes() === minute && currentTime.getSeconds() < 2;
      const reminderKey = `${toDateKey(currentTime)}:${todo.id}`;
      if (isDue && !todo.doneDates.includes(toDateKey(currentTime)) && !notifiedReminders.current.has(reminderKey)) {
        new Notification('F-todo xatırladır', { body: todo.title });
        notifiedReminders.current.add(reminderKey);
      }
    }
  }, [now, todos, notificationsEnabled]);

  function handleCreateTodo(input: NewTodoInput) {
    const todo: Todo = {
      id: crypto.randomUUID(),
      title: input.title,
      createdAt: new Date().toISOString(),
      kind: input.kind,
      days: input.days,
      time: input.time,
      doneDates: [],
      elapsed: {},
      owner: user?.id,
    };
    saveTodos([...todos, todo]);
    setFormOpen(false);
    if (input.kind === 'daily' && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission().then((permission) => setNotificationsEnabled(permission === 'granted'));
    }
  }

  function toggleDone(todo: Todo, date = todayKey) {
    saveTodos(todos.map((current) => current.id === todo.id
      ? { ...current, doneDates: current.doneDates.includes(date) ? current.doneDates.filter((key) => key !== date) : [...current.doneDates, date] }
      : current));
  }

  function startTimer(todo: Todo) {
    saveTodos(todos.map((current) => current.id === todo.id ? { ...current, activeSince: Date.now() } : current));
  }

  function pauseTimer(todo: Todo, action: 'pause' | 'stop') {
    const end = Date.now();
    const start = todo.activeSince ?? end;
    const seconds = Math.max(0, Math.floor((end - start) / 1000));
    saveTodos(todos.map((current) => current.id === todo.id ? {
      ...current,
      elapsed: { ...current.elapsed, [todayKey]: (current.elapsed[todayKey] ?? 0) + seconds },
      sessions: { ...current.sessions, [todayKey]: [...(current.sessions?.[todayKey] ?? []), { start: new Date(start).toISOString(), end: new Date(end).toISOString(), seconds, action }] },
      activeSince: undefined,
    } : current));
  }

  function getElapsed(todo: Todo, date = todayKey) {
    const runningTime = date === todayKey && todo.activeSince ? Math.max(0, Math.floor((now - todo.activeSince) / 1000)) : 0;
    return (todo.elapsed[date] ?? 0) + runningTime;
  }

  async function handleAuthSubmit(form: FormData) {
    const result = await submitEmailAuth(authMode, form);
    setAuthMessage(result.message);
    if (result.signedIn) window.setTimeout(() => setAuthOpen(false), 900);
  }

  async function handleGoogleAuth() {
    const message = await signInWithGoogle();
    if (message) setAuthMessage(message);
  }

  function handleCreate() {
    if (view === 'notes') {
      const custom = folder !== 'All' && folder !== 'Uncategorized' && folder !== TRASH_FOLDER ? folder : undefined;
      setEditingId(addNote(custom).id);
    } else {
      setNewTodoKind('once');
      setFormOpen(true);
    }
  }

  function createFolder() {
    const name = window.prompt('Yeni qovluq', 'Yeni qovluq')?.trim();
    if (!name) return;
    if (BASE_FOLDERS.includes(name) || !addFolder(name)) {
      window.alert('Bu qovluq artıq var.');
      return;
    }
    setFolder(name);
    setView('notes');
  }

  async function handleDeleteAccount(): Promise<string | null> {
    const error = await deleteAccount();
    if (error) return error;
    clearTodos();
    clearNotes();
    clearFolders();
    return null;
  }



  return (
    <main className={`app-shell ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <AppSidebar
        visible={sidebarOpen}
        user={user}
        folders={[...BASE_FOLDERS, ...customFolders]}
        counts={folderCounts}
        folder={folder}
        onFolder={(name) => { setFolder(name); setView('notes'); closeSidebarOnMobile(); }}
        onNewFolder={() => { createFolder(); closeSidebarOnMobile(); }}
        onOpenAuth={(mode) => { setAuthMode(mode); setAuthMessage(''); setAuthOpen(true); closeSidebarOnMobile(); }}
        onSignOut={() => { signOut(); closeSidebarOnMobile(); }}
        onAccount={() => { setAccountOpen(true); closeSidebarOnMobile(); }}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-content">
        <Header
          view={view}
          onViewChange={setView}
          onSidebar={() => setSidebarOpen(!sidebarOpen)}
          gridView={gridView}
          onToggleView={() => setGridView(!gridView)}
          sortLabel={sortOrder === 'oldest' ? 'Ən sonuncudan birinciyə sırala' : 'Ən birincidən sonuncuya sırala'}
          onSort={toggleSortOrder}
        />
        {syncError && <div className="sync-notice" role="alert"><span>{syncError} Qonaq todo-ları brauzerdə saxlanılıb.</span><button onClick={retrySync}>Yenidən yoxla</button></div>}
        {view === 'notes' ? (
          <NotesView notes={visibleNotes} query={query} folder={folder} gridView={gridView} onOpen={(note) => setEditingId(note.id)}/>
        ) : (
          <TasksView todos={todos} dailyTodos={todayTodos} onceTodos={onceTodos} previousDays={previousDays} today={today} todayKey={todayKey} sortOrder={sortOrder} query={query} elapsed={getElapsed} onCreate={() => { setNewTodoKind('once'); setFormOpen(true); }} onToggleDone={toggleDone} onOpenDetails={setSelectedTodo}/>
        )}
      </div>
      <BottomBar query={query} onQueryChange={setQuery} onCreate={handleCreate} createLabel={view === 'notes' ? 'Yeni qeyd' : 'Yeni tapşırıq'}/>
      <NoteEditor note={editingNote} onChange={updateNote} onDelete={deleteNoteRecord} onRestore={restoreNote} onDeletePermanently={deleteNotePermanently} onClose={() => setEditingId(null)}/>
      <TodoFormModal open={formOpen} initialKind={newTodoKind} today={today} onClose={() => setFormOpen(false)} onSubmit={handleCreateTodo}/>
      <AuthModal open={authOpen} mode={authMode} busy={busy} message={authMessage} onClose={() => setAuthOpen(false)} onModeChange={(mode) => { setAuthMode(mode); setAuthMessage(''); }} onSubmit={handleAuthSubmit} onGoogle={handleGoogleAuth}/>
      <AccountModal open={accountOpen} email={user?.email} signedIn={Boolean(user)} onClose={() => setAccountOpen(false)} onSignOut={() => { signOut(); setAccountOpen(false); }} onDeleteAccount={handleDeleteAccount}/>
      <TodoDetailsModal todo={currentSelectedTodo} todayKey={todayKey} elapsed={getElapsed} onClose={() => setSelectedTodo(null)} onDelete={async (todo) => { await deleteTodo(todo.id); setSelectedTodo(null); }} onStartTimer={startTimer} onPauseTimer={pauseTimer}/>
    </main>
  );
}
