"use client";
import { useNotifications } from "@/src/hooks/notifications/useNotificationQueries";
import "./NotificationsPage.css";
import ComposeForm from "./ComposeForm/ComposeForm";
import NotificationHistory from "./NotificationHistory/NotificationHistory";

const NotificationsPage = () => {
  const { data, isLoading, error, refetch } = useNotifications();

  return (
    <div className="notifications-page">
      <header className="notifications-page__header">
        <h1>Notifications</h1>
        <p>Email parents and students, and see what you have sent.</p>
      </header>

      <div className="notifications-page__grid">
        <ComposeForm />
        <NotificationHistory
          notifications={data?.data ?? []}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
        />
      </div>
    </div>
  );
};

export default NotificationsPage;
