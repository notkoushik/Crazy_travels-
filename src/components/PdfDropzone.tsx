import { useId, useRef, useState } from 'react'
import { getAdminAuthHeaders } from '../services/dataStore'
import { Icon } from './Icon'

interface PdfDropzoneProps {
  value: string
  onChange: (url: string) => void
  onUploadingChange?: (uploading: boolean) => void
  label?: string
  placeholder?: string
  hint?: string
}

const MAX_PDF_BYTES = 10 * 1024 * 1024

export function PdfDropzone({
  value,
  onChange,
  onUploadingChange,
  label = 'Brochure PDF',
  placeholder = 'e.g. /Packages/HONEYMOON MANALI 3D-2N.pdf',
  hint = 'Upload a PDF brochure from your device (up to 10 MB) or enter a PDF link.',
}: PdfDropzoneProps) {
  const fieldId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'device' | 'url'>('device')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const uploadPdf = async (file: File) => {
    setError('')
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file (.pdf).')
      return
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('Choose a PDF file that is 10 MB or smaller.')
      return
    }
    setUploading(true)
    onUploadingChange?.(true)
    try {
      const form = new FormData()
      form.append('file', file, file.name)
      const res = await fetch('/api/upload-pdf', {
        method: 'POST',
        headers: getAdminAuthHeaders(),
        body: form,
      })
      const result = await res.json().catch(() => null)
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error('Sign in to the admin console again before uploading.')
        }
        throw new Error(result?.error || 'The PDF upload did not finish.')
      }
      if (typeof result?.url !== 'string' || !result.url) {
        throw new Error('The server did not return a PDF link.')
      }
      onChange(result.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload PDF.')
    } finally {
      setUploading(false)
      onUploadingChange?.(false)
    }
  }

  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={fieldId} className="font-medium text-slate-700">
          {label}
        </label>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => {
              setError('')
              setMode('device')
            }}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              mode === 'device' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            From device
          </button>
          <button
            type="button"
            onClick={() => {
              setError('')
              setMode('url')
            }}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              mode === 'url' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            From URL
          </button>
        </div>
      </div>

      {mode === 'device' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2">
          <input
            ref={fileInput}
            id={fieldId}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void uploadPdf(file)
            }}
          />
          <span className="text-[11px] text-slate-600 truncate max-w-[220px]">
            {uploading ? 'Uploading PDF…' : value ? `Attached: ${value.split('/').pop()}` : 'No PDF selected'}
          </span>
          <div className="flex items-center gap-1.5">
            {value && !uploading && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 hover:text-rose-600"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              <Icon name="download" size={12} className="rotate-180" />
              <span>{uploading ? 'Uploading…' : value ? 'Replace PDF' : 'Choose PDF'}</span>
            </button>
          </div>
        </div>
      ) : (
        <input
          id={fieldId}
          type="text"
          value={value}
          onChange={(event) => {
            setError('')
            onChange(event.target.value)
          }}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
        />
      )}

      {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}
