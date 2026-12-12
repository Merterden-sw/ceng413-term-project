import { useContext } from 'react'
import { WorkspaceDataContext } from './WorkspaceDataContext.js'

function useWorkspaceData() {
  const context = useContext(WorkspaceDataContext)

  if (!context) {
    throw new Error('useWorkspaceData must be used within a WorkspaceDataProvider')
  }

  return context
}

export default useWorkspaceData
