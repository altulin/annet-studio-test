import { Check, ClipboardList, ListChecks, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { fetchExamples, readTasks, saveTasks } from './tasks'
import type { Task } from './tasks'

export function App() {
  const [tasks, setTasks] = useState<Task[] | null>(readTasks)
  const [draft, setDraft] = useState('')
  const [storageError, setStorageError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const waitingForExamples = tasks === null

  useEffect(() => {
    if (!waitingForExamples) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4000)
    let active = true

    fetchExamples(controller.signal)
      .then((examples) => {
        if (active) setTasks((current) => current ?? examples)
      })
      .catch(() => {
        if (active) setTasks((current) => current ?? [])
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [waitingForExamples])

  useEffect(() => {
    if (tasks === null) return

    try {
      saveTasks(tasks)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [tasks])

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return

    const task = { id: crypto.randomUUID(), title, completed: false }
    setTasks((current) => [task, ...(current ?? [])])
    setDraft('')
    inputRef.current?.focus()
  }

  function toggleTask(id: string) {
    setTasks((current) => current?.map((task) => (
      task.id === id ? { ...task, completed: !task.completed } : task
    )) ?? [])
  }

  function deleteTask(id: string) {
    setTasks((current) => current?.filter((task) => task.id !== id) ?? [])
    inputRef.current?.focus()
  }

  const total = tasks?.length ?? 0
  const completed = tasks?.filter((task) => task.completed).length ?? 0

  return (
    <main className="page">
      <section className="task-panel" aria-labelledby="page-title">
        <header className="panel-heading">
          <div className="heading-icon"><ListChecks size={25} aria-hidden="true" /></div>
          <h1 id="page-title">Список задач</h1>
        </header>

        <form className="task-form" onSubmit={addTask}>
          <label className="visually-hidden" htmlFor="task-title">Новая задача</label>
          <input
            ref={inputRef}
            id="task-title"
            autoComplete="off"
            maxLength={160}
            placeholder="Новая задача"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="add-button" disabled={!draft.trim()}>
            <Plus size={19} aria-hidden="true" />
            Добавить
          </button>
        </form>

        {waitingForExamples && <p className="list-status" role="status">Загружаем примеры…</p>}
        {!waitingForExamples && total === 0 && (
          <div className="empty-list">
            <ClipboardList size={28} aria-hidden="true" />
            <p>Пока нет задач</p>
            <span>Добавьте первую задачу выше.</span>
          </div>
        )}

        {tasks && tasks.length > 0 && (
          <ul className="task-list" aria-label="Задачи">
            {tasks.map((task) => (
              <li key={task.id} className="task-row">
                <label className="task-label">
                  <input
                    className="task-checkbox visually-hidden"
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span className="checkbox-face" aria-hidden="true"><Check size={15} strokeWidth={2.6} /></span>
                  <span className="task-title" dir="auto">{task.title}</span>
                </label>
                <button
                  type="button"
                  className="delete-button"
                  aria-label={`Удалить задачу «${task.title}»`}
                  onClick={() => deleteTask(task.id)}
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <footer className="panel-footer">
          <p aria-live="polite">
            Выполнено <strong>{completed} из {total}</strong>
          </p>
          <progress aria-label="Доля выполненных задач" max={total || 1} value={completed} />
        </footer>
        {storageError && (
          <p className="storage-message" role="alert">
            Сохранение в браузере недоступно. После перезагрузки изменения могут пропасть.
          </p>
        )}
      </section>
    </main>
  )
}
