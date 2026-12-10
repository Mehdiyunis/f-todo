'use client';

import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { formatDate, formatDuration, type Todo } from '@/lib/todos';
import { TaskItem } from './ui/TaskItem';

type TasksViewProps = {
  todos: Todo[];
  dailyTodos: Todo[];
  onceTodos: Todo[];
  previousDays: string[];
  today: Date | null;
  todayKey: string;
  sortOrder: 'oldest' | 'newest';
  query: string;
  elapsed: (todo: Todo, date?: string) => number;
  onCreate: () => void;
  onToggleDone: (todo: Todo, date?: string) => void;
  onOpenDetails: (todo: Todo) => void;
};

export function TasksView({ todos, dailyTodos, onceTodos, previousDays, today, todayKey, sortOrder, query, elapsed, onCreate, onToggleDone, onOpenDetails }: TasksViewProps) {
  const [completedOpen, setCompletedOpen] = useState(false);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const needle = query.trim().toLocaleLowerCase();
  const matches = (todo: Todo) => !needle || todo.title.toLocaleLowerCase().includes(needle);
  const byCreated = (a: Todo, b: Todo) => Date.parse(a.createdAt) - Date.parse(b.createdAt);
  const sortTasks = (items: Todo[]) => items.sort((a, b) => sortOrder === 'oldest' ? byCreated(a, b) : byCreated(b, a));

  const todayTodos = sortTasks([...dailyTodos, ...onceTodos].filter(matches));
  const pending = todayTodos.filter((todo) => !todo.doneDates.includes(todayKey));
  const completed = todayTodos.filter((todo) => todo.doneDates.includes(todayKey));

  function meta(todo: Todo, date = todayKey) {
    const parts: string[] = [];
    if (todo.kind === 'daily') {
      if (todo.time) parts.push(todo.time);
      parts.push(formatDuration(elapsed(todo, date)));
    }
    return parts.join(' · ');
  }

  return (
    <section className="page-content">
      <div className="tasks-date">{today ? formatDate(today) : 'Bu gün'}</div>
      <h2 className="section-title">To Be Completed</h2>
      {pending.length ? (
        pending.map((todo) => (
          <TaskItem key={todo.id} title={todo.title} done={false} meta={meta(todo)} onToggle={() => onToggleDone(todo)} onOpen={() => onOpenDetails(todo)} />
        ))
      ) : (
        <div className="tasks-empty">Bu gün üçün açıq tapşırıq yoxdur.</div>
      )}
      <button type="button" className="add-task" onClick={onCreate}><Plus size={18}/> Yeni tapşırıq</button>

      {completed.length > 0 && (
        <div className="completed-block">
          <button type="button" className="completed-toggle" onClick={() => setCompletedOpen(!completedOpen)} aria-expanded={completedOpen}>
            <span>Completed ({completed.length})</span>
            <ChevronDown size={20} className={completedOpen ? 'rotated' : ''}/>
          </button>
          {completedOpen && completed.map((todo) => (
            <TaskItem key={todo.id} title={todo.title} done meta={meta(todo)} onToggle={() => onToggleDone(todo)} onOpen={() => onOpenDetails(todo)} />
          ))}
        </div>
      )}

      {previousDays.length > 0 && (
        <div className="completed-block">
          {previousDays.map((key) => {
            const date = new Date(`${key}T12:00:00`);
            const items = sortTasks(todos.filter((todo) => todo.kind === 'daily' && todo.createdAt.slice(0, 10) <= key && todo.days.includes(date.getDay()) && matches(todo)));
            if (!items.length) return null;
            const isOpen = expandedDate === key;
            return (
              <div key={key}>
                <button type="button" className="completed-toggle" onClick={() => setExpandedDate(isOpen ? null : key)} aria-expanded={!!isOpen}>
                  <span>{formatDate(date)}</span>
                  <ChevronDown size={20} className={isOpen ? 'rotated' : ''}/>
                </button>
                {isOpen && items.map((todo) => (
                  <TaskItem key={todo.id} title={todo.title} done={todo.doneDates.includes(key)} meta={meta(todo, key)} onToggle={() => onToggleDone(todo, key)} onOpen={() => onOpenDetails(todo)} />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
