import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api/errors";

const roles = [
  { value: "student", icon: "🎒", title: "Student", text: "Join classes and submit work" },
  { value: "teacher", icon: "🧑‍🏫", title: "Teacher", text: "Create courses and grade" },
];

const steps = [
  { n: "1", title: "Create your account", text: "Takes less than a minute" },
  { n: "2", title: "Join with a class code", text: "Your teacher shares a 6-character code" },
  { n: "3", title: "Start learning", text: "Lessons, assignments and marks in one place" },
];

const UserIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0" />
  </svg>
);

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

// password strength: 0-4
function strength(pw) {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const strengthLabel = ["Too short", "Weak", "Okay", "Good", "Strong"];
const strengthColor = ["bg-slate-200", "bg-red-400", "bg-amber-400", "bg-lime-500", "bg-emerald-500"];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const score = form.password ? strength(form.password) : 0;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/login");
    } catch (err) {
      setError(errMsg(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-800 placeholder-slate-400 outline-none transition focus:border-transparent focus:ring-2 focus:ring-violet-500";
  const iconWrap = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400";

  return (
    <div className="fixed inset-0 z-50 flex overflow-auto bg-slate-50">
      {/* LEFT: brand panel (desktop only) */}
      <div className="relative hidden flex-1 overflow-hidden bg-[linear-gradient(135deg,#c026d3,#7c3aed,#4f46e5)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="animate-float absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="animate-float absolute -bottom-32 left-0 h-96 w-96 rounded-full bg-indigo-300/20 blur-3xl [animation-delay:2s]" />
        <div className="animate-float absolute left-1/3 top-1/2 h-40 w-40 rounded-full bg-fuchsia-200/20 blur-2xl [animation-delay:4s]" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">
            Your class,
            <br />
            <span className="text-fuchsia-200">one click away.</span>
          </h2>
          <p className="mt-4 text-white/80">Join in three simple steps.</p>

          <div className="mt-10 space-y-5">
            {steps.map((s) => (
              <div key={s.n} className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-lg font-bold backdrop-blur">
                  {s.n}
                </div>
                <div>
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-sm text-white/70">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-white/60">© {new Date().getFullYear()} My Class LMS</p>
      </div>

      {/* RIGHT: form */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md py-6">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800">Create your account ✨</h1>
          <p className="mt-2 text-slate-500">Mihiri welawakin ready wenna puluwan.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Role cards */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">I am a</label>
              <div className="grid grid-cols-2 gap-3">
                {roles.map((r) => {
                  const active = form.role === r.value;
                  return (
                    <button
                      type="button"
                      key={r.value}
                      onClick={() => setForm({ ...form, role: r.value })}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        active
                          ? "border-violet-500 bg-violet-50 shadow-md shadow-violet-500/10"
                          : "border-slate-200 bg-white hover:border-violet-300"
                      }`}
                    >
                      <div className="text-2xl">{r.icon}</div>
                      <p className={`mt-1 font-semibold ${active ? "text-violet-700" : "text-slate-800"}`}>{r.title}</p>
                      <p className="text-xs text-slate-500">{r.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Full name</label>
              <div className="relative">
                <span className={iconWrap}><UserIcon /></span>
                <input className={inputClass} placeholder="Your name" value={form.name} onChange={set("name")} required />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <div className="relative">
                <span className={iconWrap}><MailIcon /></span>
                <input className={inputClass} type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <span className={iconWrap}><LockIcon /></span>
                <input
                  className={`${inputClass} pr-16`}
                  type={showPw ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  value={form.password}
                  onChange={set("password")}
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

              {/* strength meter */}
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-all ${i <= score ? strengthColor[score] : "bg-slate-200"}`}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Password strength: {strengthLabel[score]}</p>
                </div>
              )}
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] py-3 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Already account ekak thiyenawada?{" "}
            <Link className="font-semibold text-violet-600 hover:text-violet-800" to="/login">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}