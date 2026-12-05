import { useState } from "react";
import api from "./api";

const wide = { maxWidth: "none", width: "100%" };

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    try {
      const res = await api.post("/auth/login/", { username, password });
      localStorage.setItem("access", res.data.access);
      onLogin(res.data.access);
    } catch {
      setError("Wrong username or password");
    }
  };

  return (
    <div>
      <h2 style={{ margin: "0 0 4px", color: "#0e3b2e" }}>Welcome back</h2>
      <p className="meta" style={{ marginBottom: 16 }}>
        Log in to see today's surplus food.
      </p>
      <input
        style={wide}
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        style={wide}
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button style={{ width: "100%", marginTop: 12 }} onClick={handleLogin}>
        Login
      </button>
      {error && <p style={{ color: "#c0392b" }}>{error}</p>}
    </div>
  );
}

export default Login;