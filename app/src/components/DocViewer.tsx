import { useEffect, useState } from 'react'
import type { StoredFile } from '../data/types'
import { DOC_KIND_LABELS } from '../data/types'
import { formatDate } from '../data/dates'

interface Props {
  file: StoredFile
  /** Text to look for in the document, shown above the pages. */
  quote?: string
  onClose: () => void
}

/** Shows an uploaded letter: its photos in order, or a link to open the PDF. */
export function DocViewer({ file, quote, onClose }: Props) {

  return (
    <div className="form">
      <header className="form-head">
        <button type="button" className="link" onClick={onClose}>
          חזרה
        </button>
        <h1>{DOC_KIND_LABELS[file.kind]}</h1>
        <span />
      </header>
      <p className="muted">
        {file.issuer ? `${file.issuer} · ` : ''}
        {file.documentDate ? `מתאריך ${formatDate(file.documentDate)} · ` : ''}
        הועלה ב-{formatDate(file.uploadedAt.slice(0, 10))}
      </p>
      {quote ? (
        <div className="field">
          <span>הפריט נלקח מהקטע</span>
          <blockquote>{quote}</blockquote>
        </div>
      ) : null}
      {file.warnings?.length ? (
        <div className="notice">
          {file.warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      ) : null}
      <div className="doc-pages">
        {file.pages.map((p, i) => (
          <Page key={i} page={p} index={i} />
        ))}
      </div>
    </div>
  )
}

function Page({ page, index }: { page: StoredFile['pages'][number]; index: number }) {
  const url = useObjectUrl(page.blob)
  if (!url) return null
  return page.mimeType.startsWith('image/') ? (
    <img src={url} alt={`עמוד ${index + 1}`} />
  ) : (
    <a className="secondary doc-link" href={url} target="_blank" rel="noreferrer">
      פתיחת {page.name || 'הקובץ'}
    </a>
  )
}

/** An object URL for a blob, revoked when the blob changes or the component unmounts. */
// eslint-disable-next-line react-refresh/only-export-components
export function useObjectUrl(blob: Blob | undefined): string {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!blob) return
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => {
      URL.revokeObjectURL(u)
      setUrl('')
    }
  }, [blob])
  return url
}
