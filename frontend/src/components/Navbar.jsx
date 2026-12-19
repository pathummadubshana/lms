import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-indigo-600 text-white px-6 py-3 flex items-center justify-between">
      <Link to="/" className="font-bold text-lg">My Class LMS</Link>
      {user && (
        <div className="flex items-center gap-4 text-sm">
          <span>{user.name} ({user.role})</span>
          <button onClick={handleLogout} className="bg-white text-indigo-600 px-3 py-1 rounded">
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}