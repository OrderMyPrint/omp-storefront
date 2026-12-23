/**
 * The customer's private artwork link (omp-api src/artwork). Requests go through this site's /api/*;
 * the file itself goes straight to storage with the one-time address the API issues.
 */
export type ArtworkSlot = {
  key: string;
  label: string;
  printArea: string | null;
  bleedMm: string | null;
  safeMm: string | null;
  acceptedTypes: string[];
  maxMb: number;
  status: string;
  canUpload: boolean;
  file: { name: string; version: number; submittedAt: string } | null;
  warnings: { code: string; message: string }[];
  reasons: string[];
  message: string | null;
};
export type ArtworkOrder = {
  orderNumber: string;
  expiresAt: string;
  storageReady: boolean;
  items: { id: string; product: string; quantity: number; spec: string; slots: ArtworkSlot[] }[];
};
type UploadTarget = { url: string; method: string; headers: Record<string, string> };

export class ArtworkError extends Error {
  constructor(
    message: string,
    readonly detail?: string,
  ) {
    super(message);
  }
}

/** Catches wrong files before a long upload; the API checks the real contents again. */
export function fileProblem(file: { name: string; size: number }, slot: Pick<ArtworkSlot, "acceptedTypes" | "maxMb">) {
  const type = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (!slot.acceptedTypes.includes(type))
    return `This file type can’t be used here. Send ${slot.acceptedTypes.map((t) => t.toUpperCase()).join(", ")}`;
  if (!file.size) return "This file is empty";
  if (file.size > slot.maxMb * 1024 * 1024) return `This file is larger than ${slot.maxMb} MB`;
  return null;
}

async function call<T>(token: string, path = "", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1/artwork/links/${encodeURIComponent(token)}${path}`, {
      method: path ? "POST" : "GET",
      headers: { accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ArtworkError("We can’t reach our server", "Check your connection and try again");
  }
  const data = (await response.json().catch(() => null)) as (T & { title?: string; detail?: string }) | null;
  if (response.ok && data) return data;
  if (response.status === 400 && !path)
    throw new ArtworkError("This upload link isn’t valid", "Check that you copied the whole link from our email.");
  throw new ArtworkError(data?.title ?? "Something went wrong", data?.detail ?? "Try again in a moment");
}

export const loadArtworkOrder = (token: string) => call<ArtworkOrder>(token);

function put(target: UploadTarget, file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(target.method, target.url);
    for (const [name, value] of Object.entries(target.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new ArtworkError("The file couldn’t be stored", "Please try again"));
    xhr.onerror = () => reject(new ArtworkError("The upload was interrupted", "Check your connection and try again"));
    xhr.send(file);
  });
}

export async function sendArtwork(
  token: string,
  input: { orderItemId: string; slotKey: string; file: File; note: string },
  onProgress: (percent: number) => void,
) {
  const { file, note, ...rest } = input;
  const started = await call<{ id: string; upload: UploadTarget }>(token, "/uploads", {
    ...rest,
    fileName: file.name,
    sizeBytes: file.size,
    ...(note.trim() ? { note: note.trim() } : {}),
  });
  await put(started.upload, file, onProgress);
  onProgress(100);
  const done = await call<{ checks: { failure?: string | null } }>(token, `/uploads/${started.id}/complete`);
  if (done.checks.failure) throw new ArtworkError("We can’t use this file", done.checks.failure);
}
