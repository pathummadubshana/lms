import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api/errors";

const features = [
  { icon: "📚", title: "Lessons anywhere", text: "Notes, videos and PDFs in one place" },
  { icon: "📝", title: "Easy assignments", text: "Submit your work and get marks online" },
  { icon: "📈", title: "Track your progress", text: "See marks and feedback instantly" },
];

const MailIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const LockIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4m-2 0h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z" />
  </svg>
);

const Logo = ({ light }) => (
  <div className="flex items-center gap-3">
    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-2xl shadow-lg ${light ? "bg-white/20 backdrop-blur" : "bg-[linear-gradient(135deg,#4f46e5,#c026d3)]"}`}>
      🎓
    </div>
    <span className={`text-xl font-bold tracking-tight ${light ? "text-white" : "text-slate-800"}`}>
      My Class LMS
    </span>
  </div>
);

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(errMsg(err, "Login failed. Check your email and password."));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-800 placeholder-slate-400 outline-none transition focus:border-transparent focus:ring-2 focus:ring-violet-500";

  return (
    // fixed inset-0: Navbar eka cover karala full screen login page ekak widihata penwanawa
    <div className="fixed inset-0 z-50 flex overflow-auto bg-slate-50">
      {/* LEFT: brand panel (desktop only) */}
      <div className="relative hidden flex-1 overflow-hidden bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        {/* floating blobs */}
        <div className="animate-float absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="animate-float absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-fuchsia-300/20 blur-3xl [animation-delay:2s]" />
        <div className="animate-float absolute right-1/3 top-1/2 h-40 w-40 rounded-full bg-indigo-200/20 blur-2xl [animation-delay:4s]" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">
            Learn smarter.
            <br />
            <span className="text-fuchsia-200">Together.</span>
          </h2>
          <p className="mt-4 text-white/80">
            Your class, your lessons and your assignments, all in one simple place.
          </p>

          <div className="mt-10 space-y-4">
            {features.map((f) => (
              <div
                key={f.title}
                className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md"
              >
                <span className="text-2xl">{f.icon}</span>
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="text-sm text-white/70">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-white/60">© {new Date().getFullYear()} My Class LMS</p>
      </div>

      {/* RIGHT: form */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800">Welcome back 👋</h1>
          <p className="mt-2 text-slate-500">Login karala oyaage class ekata yanna.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <MailIcon />
                </span>
                <input
                  className={inputClass}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <LockIcon />
                </span>
                <input
                  className={`${inputClass} pr-16`}
                  type={showPw ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-violet-600 hover:text-violet-800"
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] py-3 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Account nethnam?{" "}
            <Link className="font-semibold text-violet-600 hover:text-violet-800" to="/register">
              Register wenna
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}