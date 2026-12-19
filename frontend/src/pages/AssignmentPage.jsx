import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api, { API_URL } from "../api/client";
import { errMsg } from "../api/errors";
import { useAuth } from "../context/AuthContext";

export default function AssignmentPage() {
  const { assignmentId } = useParams();
  const { user } = useAuth();
  const isStudent = user.role === "student";

  const [assignment, setAssignment] = useState(null);
  const [mine, setMine] = useState(null);
  const [subs, setSubs] = useState([]);
  const [file, setFile] = useState(null);
  const [grades, setGrades] = useState({});   // { [submissionId]: { marks, feedback } }
  const [msg, setMsg] = useState("");

  const load = async () => {
    const a = await api.get(`/assignments/${assignmentId}`);
    setAssignment(a.data);
    if (isStudent) {
      const m = await api.get(`/assignments/${assignmentId}/mine`);
      setMine(m.data);
    } else {
      const s = await api.get(`/assignments/${assignmentId}/submissions`);
      setSubs(s.data);
    }
  };
  useEffect(() => { load(); }, [assignmentId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post(`/assignments/${assignmentId}/submit`, fd);
      setMsg("Submitted!");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Upload failed"));
    }
  };

  const setGrade = (id, key, value) =>
    setGrades({ ...grades, [id]: { ...grades[id], [key]: value } });

  const saveGrade = async (id) => {
    const g = grades[id];
    if (!g || g.marks === undefined || g.marks === "") return;
    try {
      await api.put(`/submissions/${id}/grade`, {
        marks: Number(g.marks),
        feedback: g.feedback || "",
      });
      setMsg("Saved");
      load();
    } catch (err) {
      setMsg(errMsg(err, "Could not save marks"));
    }
  };

  if (!assignment) return <p>Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{assignment.title}</h1>
        <p className="text-gray-600 whitespace-pre-wrap">{assignment.description}</p>
        <p className="text-sm mt-1">
          Due: {new Date(assignment.due_date).toLocaleString()} · {assignment.max_marks} marks
        </p>
      </div>
      {msg && <p className="text-sm text-indigo-700">{msg}</p>}

      {isStudent ? (
        <div className="bg-white p-4 rounded shadow space-y-3">
          {mine && (
            <div className="text-sm">
              <p>
                Submitted: {new Date(mine.submitted_at).toLocaleString()}
                {mine.late && <span className="text-red-600"> (late)</span>}
              </p>
              <a className="text-indigo-600" href={`${API_URL}${mine.file_url}`} target="_blank" rel="noreferrer">
                View my file
              </a>
              {mine.marks !== null && (
                <p className="font-semibold mt-2">Marks: {mine.marks} / {assignment.max_marks}</p>
              )}
              {mine.feedback && <p>Feedback: {mine.feedback}</p>}
            </div>
          )}
          {(!mine || mine.marks === null) && (
            <form onSubmit={submit} className="space-y-2">
              <input type="file" onChange={(e) => setFile(e.target.files[0])} required />
              <button className="bg-indigo-600 text-white px-4 py-2 rounded block">
                {mine ? "Resubmit" : "Submit"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Submissions ({subs.length})</h2>
          {subs.map((s) => (
            <div key={s.id} className="bg-white p-4 rounded shadow space-y-2">
              <div className="flex justify-between text-sm">
                <b>{s.student_name}</b>
                <span>
                  {new Date(s.submitted_at).toLocaleString()}
                  {s.late && <span className="text-red-600"> (late)</span>}
                </span>
              </div>
              <a className="text-indigo-600 text-sm" href={`${API_URL}${s.file_url}`} target="_blank" rel="noreferrer">
                Open file
              </a>
              <div className="flex gap-2">
                <input className="border p-1 rounded w-24" type="number" placeholder="Marks"
                  defaultValue={s.marks ?? ""} onChange={(e) => setGrade(s.id, "marks", e.target.value)} />
                <input className="border p-1 rounded flex-1" placeholder="Feedback"
                  defaultValue={s.feedback} onChange={(e) => setGrade(s.id, "feedback", e.target.value)} />
                <button onClick={() => saveGrade(s.id)} className="bg-indigo-600 text-white px-3 rounded">Save</button>
              </div>
            </div>
          ))}
          {subs.length === 0 && <p className="text-gray-500">Thama kisiwek submit karala nae.</p>}
        </div>
      )}
    </div>
  );
}