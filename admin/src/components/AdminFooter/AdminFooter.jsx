import "./AdminFooter.css";

export default function AdminFooter() {
  return (
    <footer className="af">
      <b>Futuristic Coders</b>
      <span>Innovate | Build | Lead</span>
      <span>© {new Date().getFullYear()} Admin Portal</span>
    </footer>
  );
}