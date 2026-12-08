import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import DoctorPanel from "./pages/DoctorPanel";

// Root component: decides which page to show for the current URL.
function App() {
  return (
    <Routes>
      {/* Public: login page is shown on its own, without the navigation bar */}
      <Route path="/" element={<LoginPage />} />

      {/* Protected: only logged-in users can open these pages */}
      <Route element={<ProtectedRoute />}>
        {/* These pages share MainLayout (navigation bar + content area) */}
        <Route element={<MainLayout />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          <Route path="/doctor" element={<DoctorPanel />} />
        </Route>
      </Route>

      {/* Any unknown URL redirects to the login page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
