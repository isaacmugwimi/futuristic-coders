import "./NotificationHistory.css";

const formatDate = (value) =>
  new Date(value).toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export default function NotificationHistory({notifications, isLoading, error, onRetry}) {
  return (
    <section className="notification-history">


    <h2>Sent emails</h2>
    {isLoading && <p>Loading sent emails.</p>}
    {error &&(
      <div role="alert">
        <p>Could not load sent emails.</p>
        <button type="button" onClick={()=>onRetry()}>
          Try again
        </button>

      </div>
    )}
    {!isLoading && !error && notifications.length ===0 && (<p>No emails yet. The ones you send will show here.</p>)}
    <ul>
      {notifications.map((item)=>(
        <li key={item.id}> 
        
        <strong>{item.subject}</strong>
        <span>
          {item.recipient_count} recipient(s),  {item.audience}
        </span>
        <span>{formatDate(item.created_at)}</span>
        <span className={`notification-history__status notification-history__status--${item.status}`}>{item.status}</span>

        </li>
      ))}
    </ul>
    </section>
  )
}
