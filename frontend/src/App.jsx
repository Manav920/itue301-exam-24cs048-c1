import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import DoctorPanel from "./pages/DoctorPanel";

// Root component: decides which page to show for the current URL.
function App() {
  return (
    <main className="container">
      <h1>MediSlot</h1>

      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/book" element={<BookAppointmentPage />} />
        <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        <Route path="/doctor" element={<DoctorPanel />} />

        {/* Any unknown URL redirects to the login page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
}

export default App;
