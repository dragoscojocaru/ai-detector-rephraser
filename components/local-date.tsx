"use client";

export function LocalDate({ iso }: { iso: string }) {
  const date = new Date(iso);
  return (
    <time dateTime={iso}>
      {date.toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
}
