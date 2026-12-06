const DOCUMENTS_KEY = 'docuflow_documents'
const FOLDERS_KEY = 'docuflow_folders'
const ACTIVITY_KEY = 'docuflow_activity'

export function readJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export function getStoredDocuments() {
  return readJSON(DOCUMENTS_KEY, [])
}

export function saveStoredDocuments(documents) {
  const serializable = documents.map(({ file: _file, blobUrl: _blobUrl, ...document }) => document)
  localStorage.setItem(DOCUMENTS_KEY, JSON.stringify(serializable))
}

export function getStoredFolders() {
  return readJSON(FOLDERS_KEY, ['Projects', 'University', 'Work', 'My Uploads'])
}

export function saveStoredFolders(folders) {
  localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders))
}

export function getStoredActivity() {
  return readJSON(ACTIVITY_KEY, [])
}

export function addActivity(activity) {
  const next = [
    {
      id: `${Date.now()}-${Math.random()}`,
      time: new Date().toISOString(),
      ...activity,
    },
    ...getStoredActivity(),
  ].slice(0, 40)
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next))
  return next
}
