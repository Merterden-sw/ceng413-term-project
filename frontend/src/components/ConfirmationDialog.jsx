import { AlertTriangle } from 'lucide-react'
import Modal from './Modal.jsx'

function ConfirmationDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  errorMessage,
  isConfirming = false,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="confirmation-content">
        <div className="confirmation-icon" aria-hidden="true">
          <AlertTriangle size={21} />
        </div>
        <p>{message}</p>
        {errorMessage && <p className="confirmation-error" role="alert">{errorMessage}</p>}
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="button button--danger" type="button" onClick={onConfirm} disabled={isConfirming}>
            {isConfirming ? 'Saving...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmationDialog
