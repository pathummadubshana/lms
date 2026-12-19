import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { API_URL } from "../api/client";
import { errMsg } from "../api/errors";
import { useAuth } from "../context/AuthContext";

const emptyLesson = { title: "", content: "", video_url: "" };
const emptyAsg = { title: "", description: "", due: "", max_marks: 100 };

export default function CourseDetail() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const isTeacher = user.role !== "student";

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [lesson, setLesson] = useState(emptyLesson);
  const [lessonFile, setLessonFile] = useState(null);
  const [asg, setAsg] = useState(emptyAsg);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [c, l, a] = await Promise.all([
      api.get(`/courses/${courseId}`),
      api.get(`/courses/${courseId}/lessons`),
      api.get(`/courses/${courseId}/assignments`),
    ]);
    setCourse(c.data);
    setLessons(l.data);
    setAssignments(a.data);
  };
  useEffect(() => { load(); }, [courseId]);

  const addLesson = async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const fd = new FormData();
    fd.append("title", lesson.title);
    fd.append("content", lesson.content);
    fd.append("video_url", lesson.video_url);
    if (lessonFile) fd.append("file", lessonFile);
    try {
      await api.post(`/courses/${courseId}/lessons`, fd);
      setLesson(emptyLesson); setLessonFile(null); formEl.reset(); setMsg("");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Could not add lesson"));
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
      setAsg(emptyAsg); setMsg("");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Could not add assignment"));
    }
  };

  if (!course) return <p>Loading...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{course.title}</h1>
        <p className="text-gray-600">{course.description}</p>
      </div>
      {msg && <p className="text-red-600 text-sm">{msg}</p>}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Lessons</h2>
        {isTeacher && (
          <form onSubmit={addLesson} className="bg-white p-4 rounded shadow space-y-2">
            <input className="w-full border p-2 rounded" placeholder="Lesson title" value={lesson.title}
              onChange={(e) => setLesson({ ...lesson, title: e.target.value })} required />
            <textarea className="w-full border p-2 rounded" placeholder="Notes" value={lesson.content}
              onChange={(e) => setLesson({ ...lesson, content: e.target.value })} />
            <input className="w-full border p-2 rounded" placeholder="Video link (YouTube / Drive)" value={lesson.video_url}
              onChange={(e) => setLesson({ ...lesson, video_url: e.target.value })} />
            <input type="file" onChange={(e) => setLessonFile(e.target.files[0])} />
            <button className="bg-indigo-600 text-white px-4 py-2 rounded block">Add lesson</button>
          </form>
        )}
        {lessons.map((l) => (
          <div key={l.id} className="bg-white p-4 rounded shadow">
            <h3 className="font-semibold">{l.title}</h3>
            {l.content && <p className="text-sm whitespace-pre-wrap mt-1">{l.content}</p>}
            <div className="flex gap-4 mt-2 text-sm">
              {l.video_url && <a className="text-indigo-600" href={l.video_url} target="_blank" rel="noreferrer">Watch video</a>}
              {l.file_url && <a className="text-indigo-600" href={`${API_URL}${l.file_url}`} target="_blank" rel="noreferrer">Download file</a>}
            </div>
          </div>
        ))}
        {lessons.length === 0 && <p className="text-gray-500">Lessons nae.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Assignments</h2>
        {isTeacher && (
          <form onSubmit={addAssignment} className="bg-white p-4 rounded shadow space-y-2">
            <input className="w-full border p-2 rounded" placeholder="Assignment title" value={asg.title}
              onChange={(e) => setAsg({ ...asg, title: e.target.value })} required />
            <textarea className="w-full border p-2 rounded" placeholder="Instructions" value={asg.description}
              onChange={(e) => setAsg({ ...asg, description: e.target.value })} />
            <div className="flex gap-2">
              <input className="border p-2 rounded flex-1" type="datetime-local" value={asg.due}
                onChange={(e) => setAsg({ ...asg, due: e.target.value })} required />
              <input className="border p-2 rounded w-28" type="number" min="1" value={asg.max_marks}
                onChange={(e) => setAsg({ ...asg, max_marks: e.target.value })} />
            </div>
            <button className="bg-indigo-600 text-white px-4 py-2 rounded">Add assignment</button>
          </form>
        )}
        {assignments.map((a) => (
          <Link key={a.id} to={`/assignments/${a.id}`} className="block bg-white p-4 rounded shadow hover:shadow-md">
            <h3 className="font-semibold">{a.title}</h3>
            <p className="text-xs text-gray-600">Due: {new Date(a.due_date).toLocaleString()} · {a.max_marks} marks</p>
          </Link>
        ))}
        {assignments.length === 0 && <p className="text-gray-500">Assignments nae.</p>}
      </section>
    </div>
  );
}