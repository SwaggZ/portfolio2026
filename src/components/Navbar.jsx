import "./../styles/navbar.css";
import { useNavigate } from "react-router-dom";

export default function Navbar({ active = "home" }) {
  const navigate = useNavigate();

  return (
    <header className="navWrap">
      <nav className="navBar">
        <div className="navLeft">
          <button
            className={`navBtn ${active === "home" ? "active" : ""}`}
            onClick={() => navigate("/")}
          >
            Home
          </button>
        </div>
      </nav>
    </header>
  );
}
