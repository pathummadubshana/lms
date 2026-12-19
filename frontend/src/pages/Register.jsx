import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api/errors";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/login");
    } catch (err) {
      setError(errMsg(err, "Registration failed"));
    }
  };

  return (
    <form onSubmit={submit} className="max-w-sm mx-auto bg-white p-6 rounded shadow space-y-3">
      <h1 className="text-xl font-bold">Register</h1>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <input className="w-full border p-2 rounded" placeholder="Full name" value={form.name} onChange={set("name")} required />
      <input className="w-full border p-2 rounded" type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
      <input className="w-full border p-2 rounded" type="password" placeholder="Password (min 6)" minLength={6} value={form.password} onChange={set("password")} required />
      <select className="w-full border p-2 rounded" value={form.role} onChange={set("role")}>
        <option value="student">Student</option>
        <option value="teacher">Teacher</option>
      </select>
      <button className="w-full bg-indigo-600 text-white p-2 rounded">Create account</button>
      <p className="text-sm">Already account ekak thiyenawada? <Link className="text-indigo-600" to="/login">Login</Link></p>
    </form>
  );
}