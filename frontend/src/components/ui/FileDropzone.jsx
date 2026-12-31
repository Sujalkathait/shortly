import { useCallback, useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { CheckCircle2, FileText, Trash2, UploadCloud, XCircle } from 'lucide-react'

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FileDropzone({
  accept = { 'text/csv': ['.csv'], 'text/plain': ['.txt'] },
  maxSize = 256 * 1024,
  multiple = false,
  title = 'Drag and drop file here, or click to select',
  hint = 'CSV or TXT up to 256 KB',
  progress = null, // 0..100 when active
  onFilesAccepted,
}) {
  const [items, setItems] = useState([])
  const [rejectionError, setRejectionError] = useState('')

  useEffect(() => {
    return () => {
      items.forEach(item => { if (item.preview) URL.revokeObjectURL(item.preview) })
    }
  }, [items])

  const onDrop = useCallback((acceptedFiles, fileRejections) => {
    if (fileRejections.length > 0) {
      const firstErr = fileRejections[0].errors?.[0]
      if (firstErr?.code === 'file-too-large') {
        setRejectionError(`File exceeds maximum size of ${formatBytes(maxSize)}.`)
      } else if (firstErr?.code === 'file-invalid-type') {
        setRejectionError(`Unsupported file type. Allowed: ${hint}.`)
      } else {
        setRejectionError(firstErr?.message || 'File was rejected.')
      }
    } else {
      setRejectionError('')
    }

    if (!acceptedFiles.length) return
    const mapped = acceptedFiles.map(file => ({
      file,
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      size: file.size,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      status: 'ready',
    }))

    setItems(prev => (multiple ? [...prev, ...mapped] : mapped))
    onFilesAccepted?.(acceptedFiles)
  }, [hint, maxSize, multiple, onFilesAccepted])

  const removeItem = id => {
    setItems(prev => {
      const next = prev.filter(x => x.id !== id)
      const removed = prev.find(x => x.id === id)
      if (removed?.preview) URL.revokeObjectURL(removed.preview)
      return next
    })
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple,
  })

  return (
    <div className="dropzone-wrap">
      <div
        {...getRootProps()}
        className={`dropzone ${isDragActive ? 'active' : ''}`}
      >
        <input {...getInputProps()} aria-label={title} />
        <UploadCloud size={22} strokeWidth={1.85} />
        <div className="dropzone-copy">
          <strong>{isDragActive ? 'Drop file to attach' : title}</strong>
          <span className="muted small">{hint}</span>
        </div>
      </div>

      {rejectionError && (
        <p className="error" role="alert">
          <XCircle size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
          {rejectionError}
        </p>
      )}

      {items.length > 0 && (
        <ul className="dropzone-list">
          {items.map(item => (
            <li key={item.id} className="dropzone-item">
              {item.preview ? (
                <img src={item.preview} alt={item.name} className="dropzone-thumb" />
              ) : (
                <span className="dropzone-file-icon" aria-hidden="true">
                  <FileText size={16} strokeWidth={1.85} />
                </span>
              )}
              <div className="dropzone-meta">
                <strong>{item.name}</strong>
                <span className="muted small">{formatBytes(item.size)}</span>
              </div>
              <CheckCircle2 size={16} strokeWidth={2} className="dropzone-ok" aria-label="Validated" />
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${item.name}`}
                onClick={() => removeItem(item.id)}
              >
                <Trash2 size={15} strokeWidth={1.85} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {typeof progress === 'number' && (
        <div className="dropzone-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="dropzone-progress-track">
            <div className="dropzone-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="small muted">{progress}%</span>
        </div>
      )}
    </div>
  )
}
