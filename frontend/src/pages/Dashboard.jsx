import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { errMsg } from "../api/errors";
import { useAuth } from "../context/AuthContext";

const gradients = [
  "bg-[linear-gradient(135deg,#4f46e5,#7c3aed)]",
  "bg-[linear-gradient(135deg,#c026d3,#7c3aed)]",
  "bg-[linear-gradient(135deg,#0ea5e9,#4f46e5)]",
  "bg-[linear-gradient(135deg,#10b981,#0ea5e9)]",
  "bg-[linear-gradient(135deg,#f59e0b,#ef4444)]",
  "bg-[linear-gradient(135deg,#ec4899,#f97316)]",
];
const emojis = ["📘", "🧪", "🧮", "🌍", "🎨", "💻"];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const isStudent = user.role === "student";
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState(null); // { type: "ok" | "err", text }
  const [copied, setCopied] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/courses");
      setCourses(data);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  const createCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses", { title, description });
      setTitle(""); setDescription(""); setShowForm(false);
      flash("ok", "Course created 🎉");
      load();
    } catch (err) {
      flash("err", errMsg(err, "Could not create course"));
    }
  };

  const joinCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses/join", { code });
      setCode("");
      flash("ok", "You joined the course 🎉");
      load();
    } catch (err) {
      flash("err", errMsg(err, "Could not join"));
    }
  };

  const copyCode = async (c) => {
    try {
      await navigator.clipboard.writeText(c.code);
      setCopied(c.id);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      flash("err", "Copy failed");
    }
  };

  const totalStudents = courses.reduce((sum, c) => sum + (c.student_ids?.length || 0), 0);
  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 placeholder-slate-400 outline-none transition focus:border-transparent focus:ring-2 focus:ring-violet-500";
  const primaryBtn =
    "rounded-xl bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] px-5 py-3 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0";

  return (
    <div className="space-y-8">
      {/* Toast */}
      {msg && (
        <div
          className={`fixed right-6 top-20 z-50 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
            msg.type === "ok" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] p-8 text-white shadow-xl shadow-violet-500/20">
        <div className="animate-float absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="animate-float absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-3xl [animation-delay:2s]" />

        <div className="relative">
          <p className="text-sm text-white/70">{greeting()},</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{user.name} 👋</h1>
          <p className="mt-2 max-w-md text-white/80">
            {isStudent
              ? "Oyaage courses okkoma methana. Aluth course ekakata join wenna class code eka danna."
              : "Oyaage classes manage karanna, lessons add karanna, assignments mark karanna."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur">
              <p className="text-2xl font-bold">{courses.length}</p>
              <p className="text-xs text-white/70">{courses.length === 1 ? "Course" : "Courses"}</p>
            </div>
            {!isStudent && (
              <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur">
                <p className="text-2xl font-bold">{totalStudents}</p>
                <p className="text-xs text-white/70">Students enrolled</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Action card */}
      {isStudent ? (
        <form onSubmit={joinCourse} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-800">Have a class code? 🎟️</h2>
          <p className="mb-3 text-sm text-slate-500">Teacher dunna 6-character code eka methana danna.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              className={`${inputClass} font-mono uppercase tracking-[0.3em]`}
              placeholder="A1B2C3"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            <button className={primaryBtn}>Join course</button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800">Your classes</h2>
              <p className="text-sm text-slate-500">Aluth course ekak hadala students ta join code eka denna.</p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className={showForm ? "rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-600" : primaryBtn}
            >
              {showForm ? "Cancel" : "+ New course"}
            </button>
          </div>

          {showForm && (
            <form onSubmit={createCourse} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
              <input className={inputClass} placeholder="Course title (eg: Grade 11 Maths)"
                value={title} onChange={(e) => setTitle(e.target.value)} required />
              <input className={inputClass} placeholder="Short description"
                value={description} onChange={(e) => setDescription(e.target.value)} />
              <button className={primaryBtn}>Create course</button>
            </form>
          )}
        </div>
      )}

      {/* Courses */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-800">My courses</h2>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-12 text-center">
            <div className="text-5xl">🌱</div>
            <p className="mt-3 font-semibold text-slate-700">Course kisima nae</p>
            <p className="text-sm text-slate-500">
              {isStudent ? "Class code ekak dala palaweni course ekata join wenna." : "Palaweni course eka hadanna \"+ New course\" click karanna."}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((c, i) => (
              <div
                key={c.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <Link to={`/courses/${c.id}`} className="block">
                  <div className={`relative h-24 ${gradients[i % gradients.length]}`}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15" />
                    <span className="absolute bottom-3 left-4 text-4xl drop-shadow">{emojis[i % emojis.length]}</span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-slate-800 group-hover:text-violet-700">{c.title}</h3>
                    <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">
                      {c.description || "No description"}
                    </p>
                  </div>
                </Link>

                {!isStudent && (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3">
                    <span className="text-xs text-slate-500">👥 {c.student_ids.length} students</span>
                    <button
                      onClick={() => copyCode(c)}
                      className="rounded-lg bg-white px-3 py-1 font-mono text-xs font-bold tracking-widest text-violet-700 ring-1 ring-violet-200 transition hover:bg-violet-50"
                      title="Copy join code"
                    >
                      {copied === c.id ? "Copied ✓" : c.code}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}