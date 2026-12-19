import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { errMsg } from "../api/errors";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const isStudent = user.role === "student";
  const [courses, setCourses] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const { data } = await api.get("/courses");
    setCourses(data);
  };
  useEffect(() => { load(); }, []);

  const createCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses", { title, description });
      setTitle(""); setDescription(""); setMsg("");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Could not create course"));
    }
  };

  const joinCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses/join", { code });
      setCode(""); setMsg("Joined!");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Could not join"));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My courses</h1>
      {msg && <p className="text-sm text-indigo-700">{msg}</p>}

      {isStudent ? (
        <form onSubmit={joinCourse} className="flex gap-2">
          <input className="border p-2 rounded flex-1" placeholder="Course code (eg: A1B2C3)"
            value={code} onChange={(e) => setCode(e.target.value)} required />
          <button className="bg-indigo-600 text-white px-4 rounded">Join</button>
        </form>
      ) : (
        <form onSubmit={createCourse} className="bg-white p-4 rounded shadow space-y-2">
          <input className="w-full border p-2 rounded" placeholder="Course title"
            value={title} onChange={(e) => setTitle(e.target.value)} required />
          <input className="w-full border p-2 rounded" placeholder="Description"
            value={description} onChange={(e) => setDescription(e.target.value)} />
          <button className="bg-indigo-600 text-white px-4 py-2 rounded">Create course</button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} to={`/courses/${c.id}`} className="bg-white p-4 rounded shadow hover:shadow-md">
            <h2 className="font-semibold">{c.title}</h2>
            <p className="text-sm text-gray-600">{c.description}</p>
            {!isStudent && (
              <p className="text-xs mt-2">Join code: <b>{c.code}</b> · {c.student_ids.length} students</p>
            )}
          </Link>
        ))}
        {courses.length === 0 && <p className="text-gray-500">Course nae.</p>}
      </div>
    </div>
  );
}