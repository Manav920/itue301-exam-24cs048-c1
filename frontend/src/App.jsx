import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { getHomePath } from "./utils/getHomePath";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";

// Lazy loading: role-only pages are built into their own JS chunks and are
// only downloaded the first time a user with that role opens them.
const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));

// Unknown URL: logged-in users go to their own home page, others to login.
function UnknownRouteRedirect() {
  const { token, role } = useAuth();
  return <Navigate to={token ? getHomePath(role) : "/"} replace />;
}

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
          {/* Patient pages: doctors and admins are sent to their own home page */}
          <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          </Route>

          {/* Doctor page: any other role is sent to /my-appointments (exam rule),
              where non-patients are then sent on to their own home page */}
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

          {/* Admin page: any other role is sent to its own home page */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<p>Loading admin tools…</p>}>
                  <AdminPanel />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Route>

      {/* Any unknown URL */}
      <Route path="*" element={<UnknownRouteRedirect />} />
    </Routes>
  );
}

export default App;
