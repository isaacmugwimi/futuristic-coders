import "./AdminFooter.css";

export default function AdminFooter() {
  return (
    <footer className="af">
      <div className="af__flow" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <b>
        <span className="af__dot" aria-hidden="true" />
        Futuristic Coders
      </b>
      <span>
        <b>Innovate</b> | <b>Build </b> | <b>Lead</b>
      </span>
      <span>
        © {new Date().getFullYear()} <b>Admin Portal</b>
      </span>
    </footer>
  );
}
