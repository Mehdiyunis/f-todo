'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  fromTodoRow,
  isUuid,
  sameTodo,
  TODO_STORAGE_KEY,
  Todo,
  todoTime,
  TodoRow,
  toTodoRow,
  withUuids,
} from '@/lib/todos';

function readLocalTodos(): Todo[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '[]') as Todo[];
    return Array.isArray(parsed) ? withUuids(parsed) : [];
  } catch {
    return [];
  }
}

export function useTodos(userId: string | undefined) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncAttempt, setSyncAttempt] = useState(0);

  useEffect(() => {
    setTodos(readLocalTodos());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
  }, [todos, ready]);

  useEffect(() => {
    const client = supabase;
    if (!ready || !userId || !client) return;
    const ownerId = userId;
    let cancelled = false;

    async function syncTodos() {
      const { data, error } = await client!.from('todos').select('*').order('created_at', { ascending: true });
      if (cancelled) return;
      if (error) {
        setSyncError(`Todo-lar Supabase-dən yüklənmədi: ${error.message}`);
        return;
      }

      const cloudTodos = ((data ?? []) as TodoRow[]).map((row) => fromTodoRow(row, ownerId));
      const localTodos = readLocalTodos();
      const merged = new Map<string, Todo>();
      for (const todo of cloudTodos) merged.set(todo.id, todo);
      const pushIds = new Set<string>();

      for (const localTodo of localTodos.filter((todo) => !todo.owner || todo.owner === ownerId)) {
        const current = merged.get(localTodo.id);
        if (!current) {
          // Hesaba məxsus, amma buludda olmayan todo başqa cihazda silinib.
          if (localTodo.owner === ownerId) continue;
          const added = { ...localTodo, owner: ownerId, updatedAt: localTodo.updatedAt ?? localTodo.createdAt };
          merged.set(added.id, added);
          pushIds.add(added.id);
          continue;
        }
        if (todoTime(localTodo) > todoTime(current)) {
          merged.set(localTodo.id, { ...localTodo, owner: ownerId });
          pushIds.add(localTodo.id);
        }
      }

      const accountTodos = [...merged.values()].map((todo) => ({ ...todo, owner: ownerId }));
      if (pushIds.size > 0) {
        const rows = accountTodos.filter((todo) => pushIds.has(todo.id)).map((todo) => toTodoRow(todo, ownerId));
        const { error: uploadError } = await client!.from('todos').upsert(rows);
        if (cancelled) return;
        if (uploadError) {
          setTodos(accountTodos);
          setSyncError(`Todo-lar hesaba köçürülmədi: ${uploadError.message}`);
          return;
        }
      }

      localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(accountTodos));
      setTodos(accountTodos);
      setSyncError(null);
    }

    void syncTodos();
    return () => { cancelled = true; };
  }, [ready, userId, syncAttempt]);

  const retrySync = useCallback(() => setSyncAttempt((attempt) => attempt + 1), []);

  const saveTodos = useCallback((incoming: Todo[]) => {
    const now = new Date().toISOString();
    const changedIds = new Set<string>();
    const previousById = new Map(todos.map((todo) => [todo.id, todo]));
    const nextTodos = withUuids(incoming).map((todo) => {
      const previous = previousById.get(todo.id);
      if (!previous || !sameTodo(previous, todo)) {
        changedIds.add(todo.id);
        return { ...todo, updatedAt: now, owner: userId ?? todo.owner };
      }
      return todo;
    });

    setTodos(nextTodos);
    localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(nextTodos));
    if (userId && supabase) {
      const rows = nextTodos.filter((todo) => changedIds.has(todo.id)).map((todo) => toTodoRow(todo, userId));
      if (rows.length) {
        void supabase.from('todos').upsert(rows).then(({ error }) => {
          setSyncError(error ? `Todo-lar Supabase-də saxlanmadı: ${error.message}` : null);
        });
      }
    }
  }, [todos, userId]);

  const deleteTodo = useCallback(async (todoId: string) => {
    const removeLocal = () => setTodos((current) => current.filter((todo) => todo.id !== todoId));
    if (!isUuid(todoId)) {
      removeLocal();
      return;
    }
    if (userId && supabase) {
      const { error } = await supabase.from('todos').delete().eq('id', todoId);
      if (error) {
        setSyncError(`Todo silinmədi: ${error.message}`);
        return;
      }
    }
    removeLocal();
  }, [userId]);

  const clear = useCallback(() => {
    setTodos([]);
    localStorage.removeItem(TODO_STORAGE_KEY);
  }, []);

  return { todos, ready, syncError, retrySync, saveTodos, deleteTodo, clear };
}
