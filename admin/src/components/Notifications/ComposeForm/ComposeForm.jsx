"use client";

import { useSendNotification } from "@/src/hooks/notifications/useNotificationMutations";
import { useState } from "react";
import "./ComposeForm.css"

const EMPTY = {
  audience: "parents",
  customeEmail: "",
  subject: "",
  message: "",
};

const PROGRESS_REPORT = {
  audience: "custom",
  subject: "Progress report:[child's name]",
  message:
    "Dear parent,\n\nModule:\nAttendance:\nWhat they can do now:\nNext step:\n\nRegards,\nFuturistic Coders",
};

export default function ComposeForm() {
  const [form, setForm] = useState(EMPTY);
  const { mutate, isPending, data, error, reset } = useSendNotification();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (data || error) reset();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const isBulk = form.audience !== "custom";
    if (isBulk && !window.confirm(`Send this emial to: ${form.audience}?`))
      return;
    mutate(form, { onSuccess: () => setForm(EMPTY) });
  };

  return (
    <form className="compose-form" onSubmit={handleSubmit}>
      <label>
        Send to
        <select name="audience" value={form.audience} onChange={handleChange}>
          <option value="audience">All parents</option>
          <option value="students">All students</option>
          <option value="both">Parents and students</option>
          <option value="custom"> one email address</option>
        </select>
      </label>
    </form>
  );
}
