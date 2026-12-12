import { AlertTriangle } from 'lucide-react'
import Modal from './Modal.jsx'

function ConfirmationDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="confirmation-content">
        <div className="confirmation-icon" aria-hidden="true">
          <AlertTriangle size={21} />
        </div>
        <p>{message}</p>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="button button--danger" type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmationDialog
