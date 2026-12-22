import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import CourseDetail from "./pages/CourseDetail";
import AssignmentPage from "./pages/AssignmentPage";

export default function App() {
  return (
    <div className="min-h-screen w-full bg-slate-50">
      <Navbar />
      {/* max-w ain kala: page eka full width */}
      <main className="w-full px-4 py-6 sm:px-8 lg:px-12">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/courses/:courseId" element={<ProtectedRoute><CourseDetail /></ProtectedRoute>} />
          <Route path="/assignments/:assignmentId" element={<ProtectedRoute><AssignmentPage /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
}