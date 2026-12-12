import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Epics from './pages/Epics.jsx'
import Projects from './pages/Projects.jsx'
import Requirements from './pages/Requirements.jsx'
import PlaceholderPage from './components/PlaceholderPage.jsx'
import WorkspaceDataProvider from './data/WorkspaceDataProvider.jsx'

const placeholderDescriptions = {
  'Test Cases': 'Build a reliable suite of tests linked to your requirements.',
  Sprints: 'Plan sprint goals and track work across your team.',
  'Test Execution': 'Record test runs and follow up on failed checks.',
  History: 'Review recent changes across your ReqTrack workspace.',
}

function App() {
  return (
    <WorkspaceDataProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="projects" element={<Projects />} />
          <Route path="epics" element={<Epics />} />
          <Route path="requirements" element={<Requirements />} />
          {Object.entries(placeholderDescriptions).map(([pageName, description]) => (
            <Route
              key={pageName}
              path={pageName.toLowerCase().replaceAll(' ', '-')}
              element={<PlaceholderPage pageName={pageName} description={description} />}
            />
          ))}
        </Route>
        <Route
          path="*"
          element={
            <MainLayout>
              <PlaceholderPage
                pageName="Page not found"
                description="The page you are looking for doesn't exist or may have moved."
              />
            </MainLayout>
          }
        />
      </Routes>
    </WorkspaceDataProvider>
  )
}

export default App
