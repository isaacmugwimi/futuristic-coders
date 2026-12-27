"use client";

import { useState } from "react";
import { Bell, CheckCircle2, Send, Users, XCircle } from "lucide-react";
import { useNotifications } from "@/src/hooks/notifications/useNotificationQueries";
import ComposeForm from "./ComposeForm/ComposeForm";
import NotificationHistory from "./NotificationHistory/NotificationHistory";
import "./NotificationsPage.css";

export default function NotificationsPage() {
  const { data, isLoading, error, refetch } = useNotifications();
  const [seed, setSeed] = useState({ key: 0, values: null });
  const items = data?.data ?? [];
  const sent = items.filter((i) => i.status === "sent");

  const stats = [
    { label: "Sends", value: items.length, icon: Send },
    { label: "Delivered to Resend", value: sent.length, icon: CheckCircle2 },
    { label: "Failed", value: items.length - sent.length, icon: XCircle },
    {
      label: "Emails sent",
      value: sent.reduce((n, i) => n + i.recipient_count, 0),
      icon: Users,
    },
  ];

  const reuse = (item) => {
    setSeed((s) => ({
      key: s.key + 1,
      values: {
        audience: item.audience,
        customEmail: "",
        subject: item.subject,
        message: item.message,
      },
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="notifications-page">
      <header className="notifications-page__header">
        <span className="notifications-page__bell">
          <Bell size={24} />
        </span>
        <div>
          <h1>Notification center</h1>
          <p>Email parents and students, and track what you have sent.</p>
        </div>
      </header>

      <dl className="notifications-page__stats">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label}>
            <dt>
              <Icon size={16} /> {label}
            </dt>
            <dd>{isLoading ? "–" : value}</dd>
          </div>
        ))}
      </dl>

      <div className="notifications-page__grid">
        <ComposeForm key={seed.key} initial={seed.values} />
        <NotificationHistory
          notifications={items}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          onReuse={reuse}
        />
      </div>
    </div>
  );
}
