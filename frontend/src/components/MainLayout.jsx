import { Outlet } from "react-router-dom";
import NavBar from "./NavBar";
import "./MainLayout.css";

// Shared layout for all pages that need the navigation bar.
// <Outlet /> is where React Router renders the current child page.
function MainLayout() {
  return (
    <div className="layout">
      <NavBar />
      <main className="layout-content">
        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
