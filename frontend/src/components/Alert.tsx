interface AlertProps {
  type?: "error" | "success";
  children: React.ReactNode;
}

export function Alert({ type = "error", children }: AlertProps) {
  return (
    <div className={`alert alert--${type}`} role={type === "error" ? "alert" : "status"}>
      <span aria-hidden="true">{type === "error" ? "!" : "✓"}</span>
      <p>{children}</p>
    </div>
  );
}
