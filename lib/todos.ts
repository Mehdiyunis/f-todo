export type TodoKind = 'once' | 'daily';
export type TimerSession = {
  start: string;
  end: string;
  seconds: number;
  action: 'pause' | 'stop';
};

export type Todo = {
  id: string;
  title: string;
  createdAt: string;
  kind: TodoKind;
  days: number[];
  time: string;
  doneDates: string[];
  elapsed: Record<string, number>;
  sessions?: Record<string, TimerSession[]>;
  activeSince?: number;
  updatedAt?: string;
  owner?: string;
  /** Lokal dəyişiklik hələ Supabase-ə yüklənməyib. */
  pendingSync?: boolean;
};

export type TodoRow = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  kind: TodoKind;
  days: number[];
  time: string;
  done_dates: string[];
  elapsed: Record<string, number>;
  sessions: Record<string, TimerSession[]>;
  updated_at?: string;
};

export const TODO_STORAGE_KEY = 'f-todo-items-v1';
export const SORT_STORAGE_KEY = 'f-todo-sort-order-v1';
export const WEEKDAY_LABELS = ['B.e', 'Ç.a', 'Çər', 'C.a', 'Cüm', 'Şən', 'Baz'];
const WEEKDAY_NAMES = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə'];
const MONTH_NAMES = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function newUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Supabase `id` sütunu UUID-dir; köhnə `Date.now()-random` ID-ləri cihazda dəyişdirir. */
export function withUuids(todos: Todo[]): Todo[] {
  const used = new Set(todos.map((todo) => todo.id).filter(isUuid));
  return todos.map((todo) => {
    if (isUuid(todo.id)) return todo;
    let id = newUuid();
    while (used.has(id)) id = newUuid();
    used.add(id);
    return { ...todo, id };
  });
}

export function todoTime(todo: Todo): number {
  const time = Date.parse(todo.updatedAt ?? todo.createdAt);
  return Number.isNaN(time) ? 0 : time;
}

function sameList<T>(a: T[] | undefined, b: T[] | undefined): boolean {
  const left = a ?? [];
  const right = b ?? [];
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sameRecord<T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined): boolean {
  const left = a ?? {};
  const right = b ?? {};
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => key === rightKeys[index] && left[key] === right[key]);
}

export function sameTodo(a: Todo, b: Todo): boolean {
  return a.title === b.title
    && a.createdAt === b.createdAt
    && a.kind === b.kind
    && a.time === b.time
    && a.activeSince === b.activeSince
    && a.owner === b.owner
    && sameList(a.days, b.days)
    && sameList(a.doneDates, b.doneDates)
    && sameRecord(a.elapsed, b.elapsed)
    && sameRecord(a.sessions, b.sessions);
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatDate(date: Date | null, includeWeekday = true): string {
  if (!date) return '—';
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}${includeWeekday ? `, ${WEEKDAY_NAMES[date.getDay()]}` : ''}`;
}

export function formatDuration(seconds: number): string {
  return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function toTodoRow(todo: Todo, userId: string): TodoRow {
  return {
    id: todo.id,
    user_id: userId,
    title: todo.title,
    created_at: todo.createdAt,
    kind: todo.kind,
    days: todo.days,
    time: todo.time,
    done_dates: todo.doneDates,
    elapsed: todo.elapsed,
    sessions: todo.sessions ?? {},
    updated_at: todo.updatedAt ?? todo.createdAt,
  };
}

export function fromTodoRow(row: TodoRow, owner: string): Todo {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    kind: row.kind,
    days: row.days ?? [],
    time: row.time ?? '',
    doneDates: row.done_dates ?? [],
    elapsed: row.elapsed ?? {},
    sessions: row.sessions ?? {},
    updatedAt: row.updated_at ?? row.created_at,
    owner,
    pendingSync: false,
  };
}

export function getPreviousTodoDays(todos: Todo[], today: Date | null): string[] {
  const recurring = todos.filter((todo) => todo.kind === 'daily');
  if (!today || recurring.length === 0) return [];

  const firstTodoDay = new Date(Math.min(...recurring.map((todo) => new Date(todo.createdAt).getTime())));
  firstTodoDay.setHours(0, 0, 0, 0);
  const cursor = new Date(today);
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() - 1);

  const dates: string[] = [];
  while (cursor >= firstTodoDay) {
    const key = toDateKey(cursor);
    if (recurring.some((todo) => todo.createdAt.slice(0, 10) <= key && todo.days.includes(cursor.getDay()))) {
      dates.push(key);
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return dates;
}
