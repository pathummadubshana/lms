import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { API_URL } from "../api/client";
import { errMsg } from "../api/errors";
import { useAuth } from "../context/AuthContext";

const emptyLesson = { title: "", content: "", video_url: "" };
const emptyAsg = { title: "", description: "", due: "", max_marks: 100 };

const gradients = [
  "bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)]",
  "bg-[linear-gradient(135deg,#0ea5e9,#4f46e5,#7c3aed)]",
  "bg-[linear-gradient(135deg,#10b981,#0ea5e9,#4f46e5)]",
  "bg-[linear-gradient(135deg,#f59e0b,#ef4444,#c026d3)]",
];

function pickGradient(text = "") {
  let sum = 0;
  for (const ch of text) sum += ch.charCodeAt(0);
  return gradients[sum % gradients.length];
}

function dueInfo(due) {
  const diff = new Date(due) - new Date();
  const days = Math.ceil(diff / 86400000);
  if (diff < 0) return { label: "Overdue", cls: "bg-red-100 text-red-700" };
  if (days <= 2) return { label: days <= 1 ? "Due today" : `Due in ${days} days`, cls: "bg-amber-100 text-amber-700" };
  return { label: `Due in ${days} days`, cls: "bg-emerald-100 text-emerald-700" };
}

function toLocalInput(iso) {
  // ISO date -> datetime-local input value (browser local time)
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">{title}</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const typeLabel = { course: "course", lesson: "lesson", assignment: "assignment" };

export default function CourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isTeacher = user.role !== "student";

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [lesson, setLesson] = useState(emptyLesson);
  const [lessonFile, setLessonFile] = useState(null);
  const [asg, setAsg] = useState(emptyAsg);
  const [tab, setTab] = useState("lessons");
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [showAsgForm, setShowAsgForm] = useState(false);
  const [msg, setMsg] = useState(null); // { type: "ok" | "err", text }
  const [copied, setCopied] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(null);   // { type, id }
  const [form, setForm] = useState({});
  const [editFile, setEditFile] = useState(null);
  const [deleting, setDeleting] = useState(null); // { type, id, name }
  const [saving, setSaving] = useState(false);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  const load = async () => {
    try {
      const [c, l, a] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/courses/${courseId}/lessons`),
        api.get(`/courses/${courseId}/assignments`),
      ]);
      setCourse(c.data);
      setLessons(l.data);
      setAssignments(a.data);
    } catch (err) {
      setLoadError(errMsg(err, "Could not load this course"));
    }
  };
  useEffect(() => { load(); }, [courseId]);

  const addLesson = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", lesson.title);
    fd.append("content", lesson.content);
    fd.append("video_url", lesson.video_url);
    if (lessonFile) fd.append("file", lessonFile);
    try {
      await api.post(`/courses/${courseId}/lessons`, fd);
      setLesson(emptyLesson);
      setLessonFile(null);
      setShowLessonForm(false);
      flash("ok", "Lesson added 🎉");
      load();
    } catch (err) {
      flash("err", errMsg(err, "Could not add lesson"));
    }
  };

  const addAssignment = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/courses/${courseId}/assignments`, {
        title: asg.title,
        description: asg.description,
        due_date: new Date(asg.due).toISOString(),
        max_marks: Number(asg.max_marks),
      });
      setAsg(emptyAsg);
      setShowAsgForm(false);
      flash("ok", "Assignment added 🎉");
      load();
    } catch (err) {
      flash("err", errMsg(err, "Could not add assignment"));
    }
  };

  const openEdit = (type, data) => {
    if (type === "course")
      setForm({ title: data.title, description: data.description || "" });
    if (type === "lesson")
      setForm({
        title: data.title,
        content: data.content || "",
        video_url: data.video_url || "",
        file_url: data.file_url,
        remove_file: false,
      });
    if (type === "assignment")
      setForm({
        title: data.title,
        description: data.description || "",
        due: toLocalInput(data.due_date),
        max_marks: data.max_marks,
      });
    setEditFile(null);
    setEditing({ type, id: data.id });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { type, id } = editing;
      if (type === "course") {
        await api.put(`/courses/${id}`, { title: form.title, description: form.description });
      } else if (type === "lesson") {
        const fd = new FormData();
        fd.append("title", form.title);
        fd.append("content", form.content);
        fd.append("video_url", form.video_url);
        fd.append("remove_file", form.remove_file ? "true" : "false");
        if (editFile) fd.append("file", editFile);
        await api.put(`/lessons/${id}`, fd);
      } else {
        await api.put(`/assignments/${id}`, {
          title: form.title,
          description: form.description,
          due_date: new Date(form.due).toISOString(),
          max_marks: Number(form.max_marks),
        });
      }
      setEditing(null);
      flash("ok", "Changes saved ✅");
      load();
    } catch (err) {
      flash("err", errMsg(err, "Could not save changes"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      const { type, id } = deleting;
      if (type === "course") {
        await api.delete(`/courses/${id}`);
        navigate("/");
        return;
      }
      await api.delete(type === "lesson" ? `/lessons/${id}` : `/assignments/${id}`);
      setDeleting(null);
      flash("ok", "Deleted 🗑️");
      load();
    } catch (err) {
      setDeleting(null);
      flash("err", errMsg(err, "Could not delete"));
    } finally {
      setSaving(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(course.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      flash("err", "Copy failed");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 placeholder-slate-400 outline-none transition focus:border-transparent focus:ring-2 focus:ring-violet-500";
  const primaryBtn =
    "rounded-xl bg-[linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3)] px-5 py-3 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0";
  const ghostBtn = "rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-200";

  if (loadError)
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        <p className="text-3xl">😕</p>
        <p className="mt-2 font-semibold">{loadError}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold underline">Back to dashboard</Link>
      </div>
    );

  if (!course)
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-3xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );

  return (
    <div className="space-y-8">
      {msg && (
        <div
          className={`fixed right-6 top-20 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            msg.type === "ok" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Hero */}
      <section className={`relative overflow-hidden rounded-3xl p-8 text-white shadow-xl shadow-violet-500/20 ${pickGradient(course.title)}`}>
        <div className="animate-float absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="animate-float absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl [animation-delay:2s]" />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/" className="text-sm text-white/80 transition hover:text-white">← Back to dashboard</Link>
            {isTeacher && (
              <div className="flex gap-2">
                <button
                  onClick={() => openEdit("course", course)}
                  className="rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
                >
                  ✏️ Edit course
                </button>
                <button
                  onClick={() => setDeleting({ type: "course", id: course.id, name: course.title })}
                  className="rounded-xl border border-white/30 bg-red-500/70 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-red-500"
                >
                  🗑 Delete
                </button>
              </div>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{course.title}</h1>
          <p className="mt-2 max-w-2xl text-white/80">{course.description || "No description"}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2 backdrop-blur">
              <p className="text-xl font-bold">{lessons.length}</p>
              <p className="text-xs text-white/70">Lessons</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2 backdrop-blur">
              <p className="text-xl font-bold">{assignments.length}</p>
              <p className="text-xs text-white/70">Assignments</p>
            </div>
            {isTeacher && (
              <>
                <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2 backdrop-blur">
                  <p className="text-xl font-bold">{course.student_ids?.length || 0}</p>
                  <p className="text-xs text-white/70">Students</p>
                </div>
                <button
                  onClick={copyCode}
                  className="rounded-2xl border border-white/30 bg-white/20 px-4 py-2 text-left backdrop-blur transition hover:bg-white/30"
                  title="Copy join code"
                >
                  <p className="font-mono text-xl font-bold tracking-widest">{copied ? "Copied ✓" : course.code}</p>
                  <p className="text-xs text-white/70">Join code (click to copy)</p>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 rounded-2xl bg-slate-200/70 p-1.5 sm:w-fit">
        {[
          { key: "lessons", label: "📚 Lessons", count: lessons.length },
          { key: "assignments", label: "📝 Assignments", count: assignments.length },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition sm:flex-none ${
              tab === t.key ? "bg-white text-violet-700 shadow" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? "bg-violet-100 text-violet-700" : "bg-white/70"}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* LESSONS */}
      {tab === "lessons" && (
        <section className="space-y-5">
          {isTeacher && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-800">Add a lesson</h2>
                  <p className="text-sm text-slate-500">Notes, video link saha file ekak danna puluwan.</p>
                </div>
                <button onClick={() => setShowLessonForm(!showLessonForm)} className={showLessonForm ? ghostBtn : primaryBtn}>
                  {showLessonForm ? "Cancel" : "+ New lesson"}
                </button>
              </div>

              {showLessonForm && (
                <form onSubmit={addLesson} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                  <input className={inputClass} placeholder="Lesson title" value={lesson.title}
                    onChange={(e) => setLesson({ ...lesson, title: e.target.value })} required />
                  <textarea className={`${inputClass} min-h-28`} placeholder="Notes" value={lesson.content}
                    onChange={(e) => setLesson({ ...lesson, content: e.target.value })} />
                  <input className={inputClass} placeholder="Video link (YouTube / Drive)" value={lesson.video_url}
                    onChange={(e) => setLesson({ ...lesson, video_url: e.target.value })} />

                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500 transition hover:border-violet-400 hover:bg-violet-50">
                    <span className="text-2xl">📎</span>
                    <span>{lessonFile ? <b className="text-slate-800">{lessonFile.name}</b> : "Click to attach a file (PDF, DOCX, PPT, image...)"}</span>
                    <input type="file" className="hidden" onChange={(e) => setLessonFile(e.target.files[0] || null)} />
                  </label>

                  <button className={primaryBtn}>Publish lesson</button>
                </form>
              )}
            </div>
          )}

          {lessons.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-12 text-center">
              <div className="text-5xl">📭</div>
              <p className="mt-3 font-semibold text-slate-700">Lessons nae</p>
              <p className="text-sm text-slate-500">{isTeacher ? "Palaweni lesson eka add karanna." : "Teacher lessons add karama methana penawa."}</p>
            </div>
          ) : (
            <div className="relative space-y-4 pl-6 sm:pl-8">
              {/* timeline line */}
              <div className="absolute bottom-4 left-[15px] top-4 w-0.5 bg-gradient-to-b from-violet-300 to-fuchsia-200 sm:left-[19px]" />
              {lessons
                .slice()
                .reverse()
                .map((l, i) => (
                  <div key={l.id} className="relative">
                    <div className="absolute -left-6 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#4f46e5,#c026d3)] text-sm font-bold text-white shadow-md ring-4 ring-slate-50 sm:-left-8">
                      {i + 1}
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-lg">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-slate-800">{l.title}</h3>
                        <div className="flex items-center gap-2">
                          {l.created_at && (
                            <span className="text-xs text-slate-400">{new Date(l.created_at).toLocaleDateString()}</span>
                          )}
                          {isTeacher && (
                            <>
                              <button
                                onClick={() => openEdit("lesson", l)}
                                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-violet-100 hover:text-violet-700"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                onClick={() => setDeleting({ type: "lesson", id: l.id, name: l.title })}
                                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-red-100 hover:text-red-600"
                              >
                                🗑 Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      {l.content && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{l.content}</p>}

                      {(l.video_url || l.file_url) && (
                        <div className="mt-4 flex flex-wrap gap-3">
                          {l.video_url && (
                            <a href={l.video_url} target="_blank" rel="noreferrer"
                              className="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100">
                              ▶ Watch video
                            </a>
                          )}
                          {l.file_url && (
                            <a href={`${API_URL}${l.file_url}`} target="_blank" rel="noreferrer"
                              className="rounded-xl bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100">
                              ⬇ Download file
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* ASSIGNMENTS */}
      {tab === "assignments" && (
        <section className="space-y-5">
          {isTeacher && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-800">Create an assignment</h2>
                  <p className="text-sm text-slate-500">Deadline saha marks set karanna.</p>
                </div>
                <button onClick={() => setShowAsgForm(!showAsgForm)} className={showAsgForm ? ghostBtn : primaryBtn}>
                  {showAsgForm ? "Cancel" : "+ New assignment"}
                </button>
              </div>

              {showAsgForm && (
                <form onSubmit={addAssignment} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                  <input className={inputClass} placeholder="Assignment title" value={asg.title}
                    onChange={(e) => setAsg({ ...asg, title: e.target.value })} required />
                  <textarea className={`${inputClass} min-h-28`} placeholder="Instructions" value={asg.description}
                    onChange={(e) => setAsg({ ...asg, description: e.target.value })} />
                  <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">Due date</label>
                      <input className={inputClass} type="datetime-local" value={asg.due}
                        onChange={(e) => setAsg({ ...asg, due: e.target.value })} required />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">Max marks</label>
                      <input className={inputClass} type="number" min="1" value={asg.max_marks}
                        onChange={(e) => setAsg({ ...asg, max_marks: e.target.value })} />
                    </div>
                  </div>
                  <button className={primaryBtn}>Publish assignment</button>
                </form>
              )}
            </div>
          )}

          {assignments.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-12 text-center">
              <div className="text-5xl">🎯</div>
              <p className="mt-3 font-semibold text-slate-700">Assignments nae</p>
              <p className="text-sm text-slate-500">{isTeacher ? "Palaweni assignment eka hadanna." : "Assignments enakan inna."}</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {assignments.map((a) => {
                const info = dueInfo(a.due_date);
                return (
                  <div
                    key={a.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link to={`/assignments/${a.id}`} className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg font-bold text-slate-800 group-hover:text-violet-700">{a.title}</h3>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${info.cls}`}>{info.label}</span>
                      </div>
                      {a.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{a.description}</p>}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>🗓 {new Date(a.due_date).toLocaleString()}</span>
                      <span className="rounded-lg bg-violet-50 px-2 py-1 font-bold text-violet-700">{a.max_marks} marks</span>
                    </div>
                    </Link>

                    {isTeacher && (
                      <div className="flex gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                        <button
                          onClick={() => openEdit("assignment", a)}
                          className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-violet-50 hover:text-violet-700"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => setDeleting({ type: "assignment", id: a.id, name: a.title })}
                          className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-red-50 hover:text-red-600"
                        >
                          🗑 Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* EDIT MODAL */}
      {editing && (
        <Modal title={`Edit ${typeLabel[editing.type]}`} onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-3">
            <input className={inputClass} placeholder="Title" value={form.title || ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })} required />

            {editing.type === "course" && (
              <textarea className={`${inputClass} min-h-24`} placeholder="Description" value={form.description || ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            )}

            {editing.type === "lesson" && (
              <>
                <textarea className={`${inputClass} min-h-28`} placeholder="Notes" value={form.content || ""}
                  onChange={(e) => setForm({ ...form, content: e.target.value })} />
                <input className={inputClass} placeholder="Video link (YouTube / Drive)" value={form.video_url || ""}
                  onChange={(e) => setForm({ ...form, video_url: e.target.value })} />

                {form.file_url && !form.remove_file && !editFile && (
                  <div className="flex items-center justify-between rounded-xl bg-violet-50 px-4 py-3 text-sm">
                    <span className="text-violet-800">📎 Current file attached</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, remove_file: true })}
                      className="font-semibold text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {form.remove_file && (
                  <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    <span>File eka save karama ain wenawa</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, remove_file: false })}
                      className="font-semibold underline"
                    >
                      Undo
                    </button>
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500 transition hover:border-violet-400 hover:bg-violet-50">
                  <span className="text-2xl">📎</span>
                  <span>
                    {editFile ? <b className="text-slate-800">{editFile.name}</b> : form.file_url ? "Replace the file" : "Attach a file"}
                  </span>
                  <input type="file" className="hidden" onChange={(e) => setEditFile(e.target.files[0] || null)} />
                </label>
              </>
            )}

            {editing.type === "assignment" && (
              <>
                <textarea className={`${inputClass} min-h-28`} placeholder="Instructions" value={form.description || ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Due date</label>
                    <input className={inputClass} type="datetime-local" value={form.due || ""}
                      onChange={(e) => setForm({ ...form, due: e.target.value })} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Max marks</label>
                    <input className={inputClass} type="number" min="1" value={form.max_marks || ""}
                      onChange={(e) => setForm({ ...form, max_marks: e.target.value })} />
                  </div>
                </div>
              </>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={ghostBtn}>Cancel</button>
              <button disabled={saving} className={`${primaryBtn} disabled:opacity-60`}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* DELETE CONFIRM */}
      {deleting && (
        <Modal title={`Delete ${typeLabel[deleting.type]}?`} onClose={() => setDeleting(null)}>
          <div className="text-center">
            <div className="text-5xl">🗑️</div>
            <p className="mt-3 text-slate-700">
              <b>{deleting.name}</b> eka delete karanna hadanawada?
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {deleting.type === "course" && "Course eke lessons, assignments, submissions okkoma delete wenawa. "}
              {deleting.type === "assignment" && "Students la submit karapu files saha marks delete wenawa. "}
              Meka ayeth gannath be.
            </p>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => setDeleting(null)} className={ghostBtn}>Cancel</button>
            <button
              onClick={confirmDelete}
              disabled={saving}
              className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? "Deleting..." : "Yes, delete"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}