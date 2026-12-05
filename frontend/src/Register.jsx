import { useState } from "react";
import api from "./api";

const wide = { maxWidth: "none", width: "100%" };

function Register({ onDone }) {
  const [form, setForm] = useState({
    username: "",
    password: "",
    phone: "",
    role: "buyer",
  });
  const [msg, setMsg] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async () => {
    try {
      await api.post("/auth/register/", form);
      onDone();
    } catch (err) {
      setMsg(JSON.stringify(err.response?.data || "Failed"));
    }
  };

  return (
    <>
      <h2 style={{ margin: "0 0 4px", color: "#0e3b2e" }}>Create account</h2>
      <p className="meta" style={{ marginBottom: 16 }}>
        Join and help reduce food waste.
      </p>
      <input style={wide} placeholder="Username" value={form.username} onChange={set("username")} />
      <input style={wide} type="password" placeholder="Password (6+ characters)" value={form.password} onChange={set("password")} />
      <input style={wide} placeholder="Phone" value={form.phone} onChange={set("phone")} />
      <select style={wide} value={form.role} onChange={set("role")}>
        <option value="buyer">Buyer</option>
        <option value="business">Business</option>
        <option value="charity">Charity</option>
      </select>
      <button style={{ width: "100%", marginTop: 12 }} onClick={submit}>
        Create account
      </button>
      {msg && <p style={{ color: "#c0392b" }}>{msg}</p>}
    </>
  );
}

export default Register;