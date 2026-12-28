import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/AdminLogin.css";

function AdminLogin() {
  const { login, user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requiereIngreso = searchParams.get("reauth") === "1";

  useEffect(() => {
    if (requiereIngreso && user) logout();
  }, [requiereIngreso, user, logout]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const destino = "/admin";

  if (user?.app_metadata?.role === "admin" && !requiereIngreso) {
    navigate(destino, { replace: true });
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    const { error } = await login(email, password);

    setEnviando(false);

    if (error) {
      setError(error === "Invalid login credentials"
        ? "Email o contraseña incorrectos."
        : error);
      return;
    }

    navigate(destino, { replace: true });
  }

  return (
    <div className="admin-login-wrapper">
      <form className="admin-login-form" onSubmit={handleSubmit}>
        <h1>Acceso admin</h1>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && <p className="admin-login-error">{error}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}

export default AdminLogin;
