import { useId, useRef, useState, type DragEvent } from 'react'
import { getAdminAuthHeaders } from '../services/dataStore'
import { Icon } from './Icon'

interface VideoDropzoneProps {
  value: string
  onChange: (url: string) => void
  onUploadingChange?: (uploading: boolean) => void
  label?: string
  placeholder?: string
  helperText?: string
  accept?: string
  requireLandscape?: boolean
}

function assertLandscapeVideo(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    const cleanup = () => URL.revokeObjectURL(objectUrl)
    video.onloadedmetadata = () => {
      const { videoWidth, videoHeight } = video
      cleanup()
      if (videoWidth > 0 && videoHeight > 0 && videoWidth <= videoHeight) {
        reject(new Error('Only horizontal (landscape) videos are accepted. Vertical videos cannot be uploaded.'))
      } else {
        resolve()
      }
    }
    video.onerror = () => {
      cleanup()
      reject(new Error('Could not read video dimensions. Please choose a valid MP4 or WebM file.'))
    }
    video.src = objectUrl
  })
}

const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm']
const MAX_VIDEO_BYTES = 60 * 1024 * 1024

async function parseJsonError(response: Response, fallback: string) {
  const data = await response.json().catch(() => null)
  if (response.status === 401 || response.status === 403) {
    throw new Error('Sign in to the admin console again before uploading.')
  }
  if (!response.ok) {
    throw new Error(data?.error || fallback)
  }
  return data
}

export async function uploadVideoFromDevice(
  file: File,
  onProgress?: (percent: number) => void,
  requireLandscape = true,
): Promise<string> {
  if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) {
    throw new Error('Choose an MP4 or WebM video file.')
  }
  if (file.size < 1 || file.size > MAX_VIDEO_BYTES) {
    throw new Error('Choose a video file that is 60 MB or smaller.')
  }
  if (requireLandscape) {
    await assertLandscapeVideo(file)
  }

  const startRes = await fetch('/api/reel-videos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAdminAuthHeaders() },
    body: JSON.stringify({ type: file.type, size: file.size }),
  })
  const { id, chunkSize } = await parseJsonError(startRes, 'Could not start the video upload.')
  if (typeof id !== 'string' || !Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new Error('Invalid upload session returned by server.')
  }

  const totalParts = Math.ceil(file.size / chunkSize)
  onProgress?.(0)

  try {
    for (let part = 0; part < totalParts; part += 1) {
      const slice = file.slice(part * chunkSize, (part + 1) * chunkSize)
      const partRes = await fetch(`/api/reel-videos/${id}/${part}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream', ...getAdminAuthHeaders() },
        body: slice,
      })
      if (!partRes.ok) {
        await parseJsonError(partRes, 'A video chunk failed to upload. Try again.')
      }
      onProgress?.(Math.round(((part + 1) / totalParts) * 100))
    }

    const doneRes = await fetch(`/api/reel-videos/${id}/complete`, {
      method: 'POST',
      headers: getAdminAuthHeaders(),
    })
    const { url } = await parseJsonError(doneRes, 'The video could not be finalized. Try again.')
    if (typeof url !== 'string' || !url) {
      throw new Error('The server did not return a video link.')
    }
    return url
  } catch (err) {
    void fetch(`/api/reel-videos/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders(),
    }).catch(() => undefined)
    throw err
  }
}

export function VideoDropzone({
  value,
  onChange,
  onUploadingChange,
  label = 'Video',
  placeholder = '/Video/optimized/destination_kedarnath.mp4 or https://...',
  helperText = 'Upload a horizontal (landscape) MP4 or WebM video (up to 60 MB) or paste a link.',
  requireLandscape = true,
}: VideoDropzoneProps) {
  const fieldId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const pending = useRef(false)
  const [mode, setMode] = useState<'device' | 'url'>('device')
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState<number>()
  const [error, setError] = useState('')
  const uploading = progress !== undefined

  const uploadFile = async (file: File) => {
    if (pending.current) return
    pending.current = true
    setError('')
    setProgress(0)
    onUploadingChange?.(true)
    try {
      const uploadedUrl = await uploadVideoFromDevice(file, (pct) => setProgress(pct), requireLandscape)
      onChange(uploadedUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The video upload did not finish.')
    } finally {
      pending.current = false
      setProgress(undefined)
      onUploadingChange?.(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void uploadFile(file)
  }

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={fieldId} className="font-semibold text-slate-700 font-inter-tight">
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
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 transition-colors ${
            dragging ? 'border-emerald-700 bg-emerald-50/70' : 'border-slate-300 bg-slate-50/70'
          }`}
        >
          <input
            ref={fileInput}
            id={fieldId}
            type="file"
            accept="video/mp4,video/webm"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void uploadFile(file)
            }}
          />
          <div className="flex items-center gap-2.5 text-slate-600 min-w-0">
            <Icon name="video" size={18} className="shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="font-medium text-slate-800 truncate">
                {uploading ? `Uploading video (${progress}%)…` : 'Drop an MP4 or WebM video here, or browse'}
              </p>
              <p className="text-[11px] text-slate-500">{helperText}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {value && !uploading && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:text-rose-600"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              {uploading ? `${progress}%` : value ? 'Replace video' : 'Choose video'}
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
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
        />
      )}

      {value && (
        <p className="text-[11px] font-mono text-slate-500 truncate" title={value}>
          Active video: {value}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}
