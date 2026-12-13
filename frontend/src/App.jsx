import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Epics from './pages/Epics.jsx'
import Projects from './pages/Projects.jsx'
import Requirements from './pages/Requirements.jsx'
import TestCases from './pages/TestCases.jsx'
import Sprints from './pages/Sprints.jsx'
import PlaceholderPage from './components/PlaceholderPage.jsx'
import WorkspaceDataProvider from './data/WorkspaceDataProvider.jsx'

const placeholderDescriptions = {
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
          <Route path="test-cases" element={<TestCases />} />
          <Route path="sprints" element={<Sprints />} />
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
