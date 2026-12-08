import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";

// Lazy loading: DoctorPanel is built into its own JS chunk and is only
// downloaded the first time a doctor opens /doctor (not on initial page load).
const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));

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
          {/* Patient pages (admin may also view them); doctors go to their panel */}
          <Route
            element={<ProtectedRoute allowedRoles={["patient", "admin"]} redirectTo="/doctor" />}
          >
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          </Route>

          {/* Doctor page: any other role is sent to /my-appointments */}
          <Route
            element={<ProtectedRoute allowedRoles={["doctor"]} redirectTo="/my-appointments" />}
          >
            <Route
              path="/doctor"
              element={
                // Suspense shows the fallback while the DoctorPanel chunk downloads.
                <Suspense fallback={<p>Loading doctor tools…</p>}>
                  <DoctorPanel />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Route>

      {/* Any unknown URL redirects to the login page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
