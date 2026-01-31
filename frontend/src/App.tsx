import { useEffect, useMemo, useState } from 'react'
import './App.css'

type SettingsItem = {
  id: string
  data: unknown
  createdAt: string
  updatedAt: string
}

type SettingsListResponse = {
  items: SettingsItem[]
  total: number
  limit: number
  offset: number
}

const API_BASE = (import.meta.env.VITE_API_BASE ?? '/api').replace(/\/$/, '')
const DEFAULT_JSON = '{\n  "featureFlag": true,\n  "theme": "canyon",\n  "refreshInterval": 30\n}'

const buildUrl = (path: string) => `${API_BASE}${path}`

const formatDate = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

const truncate = (value: string, max = 140) => {
  if (value.length <= max) return value
  return `${value.slice(0, max)}...`
}

async function readResponse<T>(response: Response): Promise<T | null> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as T
  } catch {
    return text as unknown as T
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T | null> {
  const response = await fetch(buildUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  })

  const payload = await readResponse<T>(response)

  if (!response.ok) {
    if (payload && typeof payload === 'object' && 'message' in payload) {
      throw new Error(String((payload as { message?: string }).message))
    }
    if (typeof payload === 'string' && payload.trim().length > 0) {
      throw new Error(payload)
    }
    throw new Error(`${response.status} ${response.statusText}`)
  }

  return payload
}

function App() {
  const [items, setItems] = useState<SettingsItem[]>([])
  const [total, setTotal] = useState(0)
  const [limit, setLimit] = useState(10)
  const [offset, setOffset] = useState(0)
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editorText, setEditorText] = useState(DEFAULT_JSON)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const parsedJson = useMemo(() => {
    try {
      return { value: JSON.parse(editorText), error: null }
    } catch (error) {
      return {
        value: null,
        error: error instanceof Error ? error.message : 'Invalid JSON payload',
      }
    }
  }, [editorText])

  const page = Math.floor(offset / limit) + 1
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const canGoBack = offset > 0
  const canGoForward = offset + limit < total

  const fetchSettings = async (nextOffset: number, nextLimit: number) => {
    setListLoading(true)
    setListError(null)

    const params = new URLSearchParams({
      limit: String(nextLimit),
      offset: String(nextOffset),
    })

    try {
      const data = await request<SettingsListResponse>(`/settings?${params.toString()}`)
      if (!data) return

      setItems(data.items)
      setTotal(data.total)
      setLimit(data.limit)
      setOffset(data.offset)
    } catch (error) {
      setListError(error instanceof Error ? error.message : 'Unable to load settings')
    } finally {
      setListLoading(false)
    }
  }

  useEffect(() => {
    void fetchSettings(offset, limit)
  }, [offset, limit])

  const handleSelect = (item: SettingsItem) => {
    setSelectedId(item.id)
    setEditorText(JSON.stringify(item.data, null, 2))
    setActionError(null)
  }

  const handleNew = () => {
    setSelectedId(null)
    setEditorText(DEFAULT_JSON)
    setActionError(null)
  }

  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(null), 3200)
  }

  const handleCreate = async () => {
    if (parsedJson.error) {
      setActionError(parsedJson.error)
      return
    }

    setActionLoading(true)
    setActionError(null)

    try {
      const created = await request<SettingsItem>('/settings', {
        method: 'POST',
        body: JSON.stringify(parsedJson.value),
      })

      if (created) {
        setSelectedId(created.id)
        setEditorText(JSON.stringify(created.data, null, 2))
        showNotice('Settings created and ready to edit.')
      }

      await fetchSettings(0, limit)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to create settings')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdate = async () => {
    if (!selectedId) return
    if (parsedJson.error) {
      setActionError(parsedJson.error)
      return
    }

    setActionLoading(true)
    setActionError(null)

    try {
      const updated = await request<SettingsItem>(`/settings/${selectedId}`, {
        method: 'PUT',
        body: JSON.stringify(parsedJson.value),
      })

      if (updated) {
        setEditorText(JSON.stringify(updated.data, null, 2))
        showNotice('Changes saved successfully.')
      }

      await fetchSettings(offset, limit)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update settings')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    setActionLoading(true)
    setActionError(null)

    try {
      await request(`/settings/${selectedId}`, { method: 'DELETE' })
      showNotice('Settings deleted.')
      setSelectedId(null)
      setEditorText(DEFAULT_JSON)

      const nextOffset = items.length === 1 && offset > 0 ? Math.max(0, offset - limit) : offset
      await fetchSettings(nextOffset, limit)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete settings')
    } finally {
      setActionLoading(false)
    }
  }

  const listItems = items.map((item, index) => {
    const preview = truncate(JSON.stringify(item.data))
    const isSelected = item.id === selectedId

    return (
      <button
        key={item.id}
        className={`setting-card ${isSelected ? 'selected' : ''}`}
        onClick={() => handleSelect(item)}
        style={{ animationDelay: `${index * 40}ms` }}
      >
        <div className="setting-meta">
          <span className="setting-id">{item.id}</span>
          <span className="setting-date">{formatDate(item.updatedAt)}</span>
        </div>
        <div className="setting-preview">{preview}</div>
      </button>
    )
  })

  return (
    <div className="app">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Settings Management System</p>
          <h1>Configuration Studio</h1>
          <p className="subtitle">
            Store, review, and shape JSON settings in a focused workspace.
          </p>
        </div>
        <div className="status-card">
          <div>
            <p className="stat-label">Records</p>
            <p className="stat-value">{total}</p>
          </div>
          <div>
            <p className="stat-label">Page</p>
            <p className="stat-value">
              {page} / {totalPages}
            </p>
          </div>
        </div>
      </header>

      <section className="content">
        <div className="panel list-panel">
          <div className="panel-header">
            <div>
              <h2>Settings Library</h2>
              <p className="panel-subtitle">Newest updates appear first.</p>
            </div>
            <div className="panel-actions">
              <button className="button secondary" onClick={handleNew}>
                New
              </button>
            </div>
          </div>

          <div className="filters">
            <label>
              Rows per page
              <select
                value={limit}
                onChange={(event) => setLimit(Number(event.target.value))}
              >
                {[5, 10, 20, 50].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <div className="pagination">
              <button
                className="button ghost"
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={!canGoBack || listLoading}
              >
                Prev
              </button>
              <span>
                Showing {offset + 1}-{Math.min(offset + limit, total)}
              </span>
              <button
                className="button ghost"
                onClick={() => setOffset(offset + limit)}
                disabled={!canGoForward || listLoading}
              >
                Next
              </button>
            </div>
          </div>

          {listLoading && <p className="status">Loading settings...</p>}
          {listError && <p className="status error">{listError}</p>}

          {!listLoading && items.length === 0 && (
            <p className="status">No settings yet. Create the first entry.</p>
          )}

          <div className="settings-list">
            {listItems}
          </div>
        </div>

        <div className="panel editor-panel">
          <div className="panel-header">
            <div>
              <h2>{selectedId ? 'Edit Settings' : 'Create Settings'}</h2>
              <p className="panel-subtitle">
                Paste valid JSON to persist a schemaless settings document.
              </p>
            </div>
            <div className="chip">
              {selectedId ? 'Editing' : 'Draft'}
            </div>
          </div>

          {selectedId && (
            <div className="selected-meta">
              <p>
                <span className="muted">ID</span>
                <strong>{selectedId}</strong>
              </p>
            </div>
          )}

          <label className="editor-label">
            JSON payload
            <textarea
              value={editorText}
              onChange={(event) => setEditorText(event.target.value)}
              className={parsedJson.error ? 'has-error' : ''}
              rows={14}
              spellCheck={false}
            />
          </label>

          {parsedJson.error && <p className="status error">{parsedJson.error}</p>}
          {actionError && <p className="status error">{actionError}</p>}
          {notice && <p className="status success">{notice}</p>}

          <div className="editor-actions">
            <button
              className="button primary"
              onClick={selectedId ? handleUpdate : handleCreate}
              disabled={actionLoading}
            >
              {selectedId ? 'Save changes' : 'Create settings'}
            </button>
            {selectedId && (
              <button
                className="button danger"
                onClick={handleDelete}
                disabled={actionLoading}
              >
                Delete
              </button>
            )}
          </div>

          <div className="hint-card">
            <p className="hint-title">Tip</p>
            <p>
              Need a fresh payload? Click <strong>New</strong> to reset the editor with a
              starter JSON template.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default App
