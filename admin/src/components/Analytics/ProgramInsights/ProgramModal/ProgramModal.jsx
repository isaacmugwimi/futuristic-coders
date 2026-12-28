"use client";

import { useEffect, useRef } from "react";
import { Activity, BadgeCheck, Users, Wallet, X } from "lucide-react";
import "./ProgramModal.css";

export default function ProgramModal({ program, revenue, attendance, onClose }) {
  const ref = useRef(null);

  // showModal() gives Escape-to-close and keeps focus inside the dialog
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  const rate = program.students
    ? Math.round((program.completed / program.students) * 100)
    : 0;
  const percentage = attendance?.attendance_percentage;

  const stats = [
    { label: "Students", value: program.students, icon: Users },
    { label: "Completed", value: program.completed, icon: BadgeCheck },
    { label: "Revenue", value: `KSh ${Number(revenue?.revenue ?? 0).toLocaleString("en-KE")}`, icon: Wallet },
    { label: "Attendance", value: percentage == null ? "No records" : `${percentage}%`, icon: Activity },
  ];

  return (
    <dialog
      ref={ref}
      className="program-modal"
      aria-labelledby="program-modal-title"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current.close()}
    >
      <div className="program-modal__body">
        <header>
          <h3 id="program-modal-title">{program.title}</h3>
          <button type="button" aria-label="Close" onClick={() => ref.current.close()}>
            <X size={18} />
          </button>
        </header>

        <dl>
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label}>
              <dt><Icon size={16} /> {label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <p>Completion rate <strong>{rate}%</strong></p>
        <div className="program-modal__track">
          <div style={{ width: `${rate}%` }} />
        </div>
      </div>
    </dialog>
  );
}