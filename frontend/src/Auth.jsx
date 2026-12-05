import { useState } from "react";
import Login from "./Login";
import Register from "./Register";

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: "linear-gradient(160deg, #0e3b2e 0%, #174d38 55%, #2e7d5b 100%)",
      }}
    >
      <div
        className="card"
        style={{ width: "100%", maxWidth: 400, padding: 32, borderRadius: 28 }}
      >
        {mode === "login" ? (
          <Login onLogin={onLogin} />
        ) : (
          <Register onDone={() => setMode("login")} />
        )}

        <p style={{ textAlign: "center", marginTop: 18 }}>
          <span className="meta">
            {mode === "login" ? "New here? " : "Already have an account? "}
          </span>
          <a
            href="#"
            style={{ color: "#2e7d5b", fontWeight: 600 }}
            onClick={(e) => {
              e.preventDefault();
              setMode(mode === "login" ? "register" : "login");
            }}
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </a>
        </p>
      </div>
    </div>
  );
}

export default Auth;