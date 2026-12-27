"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  GraduationCap,
  Mail,
  PenLine,
  Send,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useSendNotification } from "@/src/hooks/notifications/useNotificationMutations";
import "./ComposeForm.css";

const DRAFT_KEY = "notification-draft";
const EMPTY = {
  audience: "parents",
  customEmail: "",
  subject: "",
  message: "",
};
const AUDIENCES = [
  { value: "parents", label: "Parents", icon: Users },
  { value: "students", label: "Students", icon: GraduationCap },
  { value: "both", label: "Both", icon: Mail },
  { value: "custom", label: "One person", icon: User },
];
const sign = "\n\nRegards,\nFuturistic Coders";
const TEMPLATES = {
  "Progress report":
    "Dear parent,\n\nModule:\nAttendance:\nWhat they can do now:\nNext step:" +
    sign,
  "Fee reminder":
    "Dear parent,\n\nThis is a reminder of the fee balance for [child's name]: KSh [amount], due [date]." +
    sign,
  "Class update":
    "Hello,\n\nPlease note this change to class on [date]: [details]." + sign,
  "Holiday break":
    "Hello,\n\nClasses break on [date] and resume on [date]." + sign,
};

export default function ComposeForm({ initial }) {
  const [form, setForm] = useState(initial ?? EMPTY);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { mutate, isPending, data, error, reset } = useSendNotification();

  useEffect(() => {
    if (!initial) {
      try {
        const saved = JSON.parse(localStorage.getItem(DRAFT_KEY));
        if (saved) setForm({ ...EMPTY, ...saved });
      } catch {}
    }
    setReady(true);
  }, [initial]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {}
  }, [form, ready]);

  const update = (changes) => {
    setForm((f) => ({ ...f, ...changes }));
    setConfirming(false);
    if (data || error) reset();
  };
  const handleChange = (e) => update({ [e.target.name]: e.target.value });

  const send = () => {
    setConfirming(false);
    mutate(form, { onSuccess: () => setForm(EMPTY) });
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.audience === "custom") send();
    else setConfirming(true);
  };

  return (
    <form className="compose-form" onSubmit={handleSubmit}>
      <div
        className="compose-form__audiences"
        role="group"
        aria-label="Send to"
      >
        {AUDIENCES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={form.audience === value}
            onClick={() => update({ audience: value })}
          >
            <Icon size={20} /> {label}
          </button>
        ))}
      </div>

      {form.audience === "custom" && (
        <label>
          Email address
          <input
            type="email"
            name="customEmail"
            value={form.customEmail}
            onChange={handleChange}
            required
          />
        </label>
      )}

      <label>
        Template
        <select
          value=""
          onChange={(e) =>
            update({
              subject: e.target.value,
              message: TEMPLATES[e.target.value],
            })
          }
        >
          <option value="" disabled>
            Choose a template
          </option>
          {Object.keys(TEMPLATES).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>

      <label>
        Subject
        <input
          name="subject"
          value={form.subject}
          onChange={handleChange}
          maxLength={200}
          required
        />
        <small>{form.subject.length}/200</small>
      </label>

      <div className="compose-form__tools">
        <button type="button" onClick={() => setPreview((p) => !p)}>
          {preview ? <PenLine size={16} /> : <Eye size={16} />}{" "}
          {preview ? "Edit" : "Preview"}
        </button>
        <button type="button" onClick={() => update(EMPTY)}>
          <Trash2 size={16} /> Clear draft
        </button>
      </div>

      {preview ? (
        <article className="compose-form__preview">
          <strong>{form.subject || "No subject yet"}</strong>
          <p>{form.message || "Your message will show here."}</p>
        </article>
      ) : (
        <label>
          Message
          <textarea
            name="message"
            rows={10}
            value={form.message}
            onChange={handleChange}
            required
          />
          <small>{form.message.length} characters</small>
        </label>
      )}

      {confirming ? (
        <div className="compose-form__confirm" role="alert">
          <span>
            Send to{" "}
            {form.audience === "both"
              ? "all parents and students"
              : `all ${form.audience}`}
            ?
          </span>
          <button type="button" onClick={() => setConfirming(false)}>
            Cancel
          </button>
          <button type="button" className="compose-form__send" onClick={send}>
            Yes, send
          </button>
        </div>
      ) : (
        <button
          type="submit"
          className="compose-form__send"
          disabled={isPending}
        >
          <Send size={18} /> {isPending ? "Sending…" : "Send email"}
        </button>
      )}

      {data && (
        <p role="status" className="compose-form__success">
          {data.message}
        </p>
      )}
      {error && (
        <p role="alert" className="compose-form__error">
          {error.response?.data?.message ?? "Could not send the email."}
        </p>
      )}
    </form>
  );
}
