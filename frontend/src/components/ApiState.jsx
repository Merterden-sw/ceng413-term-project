import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'

function ApiLoadingState({ message = 'Loading workspace data...' }) {
  return (
    <div className="api-state api-state--loading" role="status">
      <LoaderCircle size={22} aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

function ApiErrorState({ error, onRetry, compact = false }) {
  const details = Array.isArray(error?.details)
    ? error.details
    : error?.details
      ? [String(error.details)]
      : []

  return (
    <section className={`api-state api-state--error${compact ? ' api-state--compact' : ''}`} role="alert">
      <AlertCircle size={20} aria-hidden="true" />
      <div className="api-state-copy">
        <strong>Unable to load workspace data</strong>
        <p>{error?.message ?? 'The API request failed. Please try again.'}</p>
        {details.length > 0 && (
          <ul>
            {details.map((detail, index) => <li key={`${detail}-${index}`}>{detail}</li>)}
          </ul>
        )}
      </div>
      {onRetry && (
        <button className="button button--secondary api-retry-button" type="button" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" />
          Retry
        </button>
      )}
    </section>
  )
}

function ApiErrorNotice({ error }) {
  const details = Array.isArray(error?.details)
    ? error.details
    : error?.details
      ? [String(error.details)]
      : []

  return (
    <div className="api-error-notice" role="alert">
      <strong>{error?.message ?? 'The request failed. Please try again.'}</strong>
      {details.length > 0 && (
        <ul>
          {details.map((detail, index) => <li key={`${detail}-${index}`}>{detail}</li>)}
        </ul>
      )}
    </div>
  )
}

export { ApiErrorNotice, ApiErrorState, ApiLoadingState }
