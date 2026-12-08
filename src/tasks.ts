export type Task = {
  id: string
  title: string
  completed: boolean
}

const storageKey = 'annet-todo:tasks:v1'
const examplesUrl = 'https://dummyjson.com/todos?limit=4'

function isTask(value: unknown): value is Task {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value && typeof value.id === 'string' &&
    'title' in value && typeof value.title === 'string' &&
    'completed' in value && typeof value.completed === 'boolean'
  )
}

export function readTasks(): Task[] | null {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === null) return null

    const parsed: unknown = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed.filter(isTask) : []
  } catch {
    return []
  }
}

export function saveTasks(tasks: Task[]) {
  localStorage.setItem(storageKey, JSON.stringify(tasks))
}

function isExample(value: unknown): value is { id: number; todo: string; completed: boolean } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value && typeof value.id === 'number' &&
    'todo' in value && typeof value.todo === 'string' &&
    'completed' in value && typeof value.completed === 'boolean'
  )
}

export async function fetchExamples(signal: AbortSignal): Promise<Task[]> {
  const response = await fetch(examplesUrl, { signal })
  if (!response.ok) throw new Error(`DummyJSON: HTTP ${response.status}`)

  const data: unknown = await response.json()
  if (
    typeof data !== 'object' ||
    data === null ||
    !('todos' in data) ||
    !Array.isArray(data.todos) ||
    !data.todos.every(isExample)
  ) {
    throw new Error('DummyJSON: unexpected response')
  }

  return data.todos.map(({ id, todo, completed }) => ({
    id: `example-${id}`,
    title: todo,
    completed,
  }))
}
