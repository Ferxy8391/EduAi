interface NotificationProps {
  type?: "success" | "error";
  message: string;
}

export function Notification({
  type = "success",
  message
}: NotificationProps) {
  return (
    <div
      className={`notification notification--${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      <span aria-hidden="true">{type === "success" ? "✓" : "!"}</span>
      <p>{message}</p>
    </div>
  );
}
