/**
 * Smoke-test template apply + metadata (optional).
 *
 * Usage:
 *   $env:SMOKE_API_URL="http://localhost:3000"
 *   $env:SMOKE_TOKEN="<jwt from login>"
 *   npm run smoke:templates
 *
 * Optional:
 *   SMOKE_TEMPLATE_ID=1
 *   SMOKE_WORKOUT_DATE=2026-12-14  (local calendar day for range helper)
 */
import "dotenv/config";

const apiUrl = process.env.SMOKE_API_URL ?? "http://localhost:3000";
const token = process.env.SMOKE_TOKEN;
const templateId = process.env.SMOKE_TEMPLATE_ID
  ? Number(process.env.SMOKE_TEMPLATE_ID)
  : undefined;
const workoutDate =
  process.env.SMOKE_WORKOUT_DATE ?? new Date().toISOString().slice(0, 10);

function dayRangeUtcFromDateString(dateStr: string): {
  startDate: string;
  endDate: string;
  performedAt: string;
} {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid SMOKE_WORKOUT_DATE: ${dateStr}`);
  }
  const [y, m, d] = parts as [number, number, number];
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  const performedAt = new Date(y, m - 1, d, 12, 0, 0, 0);
  return {
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    performedAt: performedAt.toISOString(),
  };
}

async function api(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    // keep text
  }
  return { status: res.status, body };
}

async function main() {
  if (!token) {
    console.error("Set SMOKE_TOKEN to a valid JWT (login via /api/auth/login).");
    process.exit(1);
  }

  const { startDate, endDate, performedAt } = dayRangeUtcFromDateString(workoutDate);

  console.log("GET /api/workoutTemplate");
  const list = await api("/api/workoutTemplate");
  console.log(list.status, list.body);

  console.log(`GET /api/workoutMetaData?workoutDate=${workoutDate}`);
  const meta = await api(
    `/api/workoutMetaData?workoutDate=${encodeURIComponent(workoutDate)}`,
  );
  console.log(meta.status, meta.body);

  if (templateId != null && Number.isInteger(templateId) && templateId > 0) {
    console.log(`POST /api/workoutTemplate/${templateId}/apply (merge)`);
    const applied = await api(`/api/workoutTemplate/${templateId}/apply`, {
      method: "POST",
      body: JSON.stringify({
        performedAt,
        startDate,
        endDate,
        workoutDate,
        mode: "merge",
      }),
    });
    console.log(applied.status, applied.body);

    const metaAfter = await api(
      `/api/workoutMetaData?workoutDate=${encodeURIComponent(workoutDate)}`,
    );
    console.log("meta after apply", metaAfter.status, metaAfter.body);
  } else {
    console.log("Skip apply (set SMOKE_TEMPLATE_ID to test apply + metadata).");
  }

  console.log("Smoke run finished.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});