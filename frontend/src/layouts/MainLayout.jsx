import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header.jsx";
import Sidebar from "../components/Sidebar.jsx";

const pageTitles = {
  "/": "Dashboard",
  "/projects": "Projects",
  "/epics": "Epics",
  "/requirements": "Requirements",
  "/test-cases": "Test Cases",
  "/sprints": "Sprints",
  "/test-execution": "Test Execution",
  "/board": "Board",
  "/history": "History",
};

function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? "Page not found";
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onNavigate={closeSidebar} />
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}
      <div className="main-column">
        <Header title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="page-content">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

export default MainLayout;
