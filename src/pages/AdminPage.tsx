import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  collectionDefinitions,
  getCollection,
  isSiteContent,
  normalizeSiteContent,
  siteFieldDefinitions,
  updateCollection,
  type CmsRecord,
  type CollectionDefinition,
  type CollectionPath,
  type EditorField,
  type SiteContent,
  type SiteField,
  type SiteFieldDefinition,
} from "../admin/content";

type AdminTab = CollectionPath | "site" | "pageText";

declare global {
  interface Window {
    yhmCollectEditableStaticText?: () => Array<{
      key: string;
      page: string;
      label: string;
      text: string;
    }>;
  }
}

const GITHUB_API = "https://api.github.com";
const CONTENT_PATH = "public/data/content.json";
const UPLOADS_DIR = "public/uploads";
const DEFAULT_BRANCH = "main";

interface StoredSession {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

const SESSION_KEY = "yhm_gh_session";
const AUTH_KEY = "yhm_admin_authed";

// Ganti keduanya dengan username/kata sandi admin pilihan Anda.
// Catatan: ini semuanya berjalan di browser (bukan server), jadi bukan pengaman
// kriptografis; kunci nyata untuk meng-publish ke repo adalah token GitHub.
const ADMIN_USERNAME = "kkn";
const ADMIN_PASSWORD = "2026";

interface UploadResponse {
  url: string;
}

const objectiveSiteFields: Record<"yayasan" | "ra" | "mts" | "paud" | "tpq", SiteField[]> = {
  yayasan: ["profileVision", "profileMission"],
  ra: ["raVision", "raMission1", "raMission2", "raMission3"],
  mts: ["mtsVision", "mtsMission1", "mtsMission2", "mtsMission3"],
  paud: ["paudVision", "paudMission1", "paudMission2", "paudMission3"],
  tpq: ["tpqVision", "tpqMission1", "tpqMission2", "tpqMission3"],
};

function toBase64Unicode(value: string) {
  return btoa(unescape(encodeURIComponent(value)));
}

function fromBase64Unicode(b64: string) {
  return decodeURIComponent(escape(atob(b64)));
}

function ghRequest(path: string, init: RequestInit = {}, token?: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token ?? ""}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
}

interface LoadedContent {
  content: SiteContent;
  sha: string | null;
}

async function fetchContentFile(session: StoredSession, path: string = CONTENT_PATH): Promise<LoadedContent> {
  try {
    const res = await ghRequest(
      `/repos/${session.owner}/${session.repo}/contents/${path}?ref=${session.branch}`,
      {},
      session.token,
    );
    if (res.status === 404) return { content: null as unknown as SiteContent, sha: null };
    if (!res.ok) throw new Error(`Gagal membaca konten (GitHub ${res.status}).`);
    const data = await res.json();
    const content = JSON.parse(fromBase64Unicode(data.content)) as SiteContent;
    return { content, sha: data.sha };
  } catch (caught) {
    if (caught instanceof Error && caught.message.includes("404")) {
      return { content: null as unknown as SiteContent, sha: null };
    }
    throw caught;
  }
}

const CONTENT_CANDIDATES = ["public/data/content.json", "data/content.json", "content.json", "public/content.json"];

async function resolveContentPath(session: StoredSession): Promise<{ path: string; exists: boolean }> {
  for (const candidate of CONTENT_CANDIDATES) {
    const res = await ghRequest(`/repos/${session.owner}/${session.repo}/contents/${candidate}?ref=${session.branch}`, {}, session.token);
    if (res.ok) return { path: candidate, exists: true };
    if (res.status !== 404) break;
  }
  return { path: CONTENT_CANDIDATES[0], exists: false };
}

async function commitContentFile(
  session: StoredSession,
  content: SiteContent,
  sha: string | null,
  path: string = CONTENT_PATH,
): Promise<string> {
  const payload: Record<string, unknown> = {
    message: "Update konten website via admin",
    content: toBase64Unicode(JSON.stringify(content, null, 2)),
    branch: session.branch,
  };
  if (sha) payload.sha = sha;
  const res = await ghRequest(
    `/repos/${session.owner}/${session.repo}/contents/${path}`,
    { method: "PUT", body: JSON.stringify(payload) },
    session.token,
  );
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      if (body && typeof body.message === "string") detail = ` ${body.message}`;
    } catch { /* abaikan */ }
    const hint = res.status === 404
      ? " Pastikan branch benar dan folder/path `public/data` ada di repo; token perlu akses tulis (scope `repo`)."
      : "";
    throw new Error(`Gagal menyimpan konten (GitHub ${res.status}).${detail}${hint}`);
  }
  const data = await res.json();
  return data.content.sha;
}

async function commitUpload(
  session: StoredSession,
  fileName: string,
  dataUrl: string,
): Promise<string> {
  const base64 = dataUrl.split(",")[1];
  const res = await ghRequest(
    `/repos/${session.owner}/${session.repo}/contents/${UPLOADS_DIR}/${fileName}`,
    {
      method: "PUT",
      body: JSON.stringify({
        message: `Tambah unggahan ${fileName}`,
        content: base64,
        branch: session.branch,
      }),
    },
    session.token,
  );
  if (!res.ok) throw new Error(`Gagal mengunggah foto (GitHub ${res.status}).`);
  return `/uploads/${fileName}`;
}

function isValidSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  return typeof s.token === "string" && !!s.token && typeof s.owner === "string" && typeof s.repo === "string" && typeof s.branch === "string";
}

function loadSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw && isValidSession(JSON.parse(raw)) ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session: StoredSession) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function isAuthed(): boolean {
  return sessionStorage.getItem(AUTH_KEY) === "1";
}

function setAuthed(val: boolean) {
  if (val) sessionStorage.setItem(AUTH_KEY, "1");
  else sessionStorage.removeItem(AUTH_KEY);
}

function staticTextRecordId(key: string) {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  }
  return `static-${(hash >>> 0).toString(36)}`;
}

function previewUrl(value: string) {
  if (/^\/(?:uploads|images)\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|mp4|webm)$/i.test(value)) return value;
  try {
    return new URL(value).protocol === "https:" ? value : "";
  } catch {
    return "";
  }
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Foto tidak dapat dibaca."));
    };
    reader.onerror = () => reject(new Error("Foto tidak dapat dibaca."));
    reader.readAsDataURL(file);
  });
}

function emptyRecord(definition: CollectionDefinition): CmsRecord {
  const record: CmsRecord = { id: crypto.randomUUID() };
  definition.fields.forEach(field => {
    record[field.key] = "";
  });
  return { ...record, ...definition.initialValues };
}

export default function AdminPage() {
  const [session, setSession] = useState<StoredSession | null>(loadSession);
  const [authed, setAuthedState] = useState<boolean>(isAuthed);
  const [checkingSession, setCheckingSession] = useState(true);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [contentSha, setContentSha] = useState<string | null>(null);
  const [contentPath, setContentPath] = useState(CONTENT_PATH);
  const [activeTab, setActiveTab] = useState<AdminTab>("teachers.ra");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");

  async function resolveBranch(session: StoredSession): Promise<StoredSession> {
    try {
      const res = await ghRequest(`/repos/${session.owner}/${session.repo}/branches/${session.branch}`, {}, session.token);
      if (res.ok) return session;
      if (res.status === 404) {
        const infoRes = await ghRequest(`/repos/${session.owner}/${session.repo}`, {}, session.token);
        if (infoRes.ok) {
          const info = await infoRes.json() as { default_branch?: string };
          if (info.default_branch && info.default_branch !== session.branch) {
            const corrected: StoredSession = { ...session, branch: info.default_branch };
            saveSession(corrected);
            setSession(corrected);
            return corrected;
          }
        }
      }
    } catch { /* biarkan alur utama menampilkan error */ }
    return session;
  }

  async function loadContentFromRepo(currentSession: StoredSession, currentSha: string | null) {
    setLoadingContent(true);
    currentSession = await resolveBranch(currentSession);
    try {
      const discovery = await resolveContentPath(currentSession);
      setContentPath(discovery.path);
      let loaded = discovery.exists
        ? await fetchContentFile(currentSession, discovery.path)
        : { content: null as unknown as SiteContent, sha: null };
      if (!loaded.content) {
        const repoRes = await ghRequest(
          `/repos/${currentSession.owner}/${currentSession.repo}`,
          {},
          currentSession.token,
        );
        if (repoRes.status === 404) {
          let accessible = "";
          try {
            const reposRes = await ghRequest("/user/repos?per_page=100&sort=updated", {}, currentSession.token);
            if (reposRes.ok) {
              const repos = await reposRes.json() as Array<{ full_name: string }>;
              accessible = repos.length
                ? ` Repositori yang dapat diakses token: ${repos.slice(0, 20).map(repo => repo.full_name).join(", ")}${repos.length > 20 ? " (dan lainnya)" : ""}.`
                : " Token ini tidak memiliki akses ke repositori apa pun; gunakan token klasik dengan scope 'repo'.";
            }
          } catch { /* biarkan pesan utama */ }
          throw new Error(
            `Repositori "${currentSession.owner}/${currentSession.repo}" (branch ${currentSession.branch}) tidak ditemukan (404).${accessible} Pastikan owner/repo benar, repo tidak private tanpa akses token, atau repo sudah diganti nama/tahapan.`,
          );
        }
        if (!repoRes.ok) {
          throw new Error(`Tidak dapat mengakses repositori (GitHub ${repoRes.status}). Token perlu scope 'repo'; repo private butuh akses tersebut.`);
        }
        throw new Error(
          `File konten "${discovery.path}" belum ada di repo. Untuk melindungi data/foto/video Anda, admin TIDAK menulis default secara otomatis. `
          + `Pulihkan dari history GitHub (Commits) atau kirimkan ulang file ${discovery.path}.`,
        );
      }
      const normalized = normalizeSiteContent(loaded.content);
      const savedText = new Map(normalized.pageText.map(record => [record.key, record]));
      const textTargets = window.yhmCollectEditableStaticText?.() || [];
      const pageText = [
        ...textTargets.map(target => ({
          id: staticTextRecordId(target.key),
          key: target.key,
          page: target.page,
          label: target.label,
          text: savedText.get(target.key)?.text ?? target.text,
        })),
      ];
      setContent({ ...normalized, pageText });
      setContentSha(loaded.sha);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Konten tidak dapat dimuat.");
    } finally {
      setLoadingContent(false);
    }
  }

  useEffect(() => {
    const stored = loadSession();
    if (isAuthed() && stored) {
      setSession(stored);
      loadContentFromRepo(stored, null).finally(() => setCheckingSession(false));
    } else {
      setCheckingSession(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") || "");
    const password = String(formData.get("password") || "");

    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
      setError("Username atau kata sandi salah.");
      return;
    }

    setAuthed(true);
    setAuthedState(true);
    const stored = loadSession();
    if (stored) {
      setSession(stored);
      await loadContentFromRepo(stored, null);
    } else {
      setNotice("Login berhasil. Sekarang hubungkan GitHub (token) untuk mengunggah dan mempublish perubahan.");
    }
  }

  async function connectGitHub(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const token = String(formData.get("token") || "");
    const owner = String(formData.get("owner") || "").trim();
    const repo = String(formData.get("repo") || "").trim() || "yayasanHusainimaryam-github";
    const branch = String(formData.get("branch") || "").trim() || DEFAULT_BRANCH;

    if (!token || !owner) {
      setError("Token GitHub dan username GitHub (owner) diperlukan.");
      return;
    }

    try {
      const res = await ghRequest("/user", {}, token);
      if (!res.ok) throw new Error("Token GitHub tidak valid atau tidak punya akses ke repositori.");
      const next: StoredSession = { token, owner, repo, branch };
      saveSession(next);
      setSession(next);
      setContentSha(null);
      await loadContentFromRepo(next, null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Koneksi GitHub gagal.");
    }
  }

  async function handleLogout() {
    clearSession();
    setAuthed(false);
    setAuthedState(false);
    setSession(null);
    setContent(null);
    setContentSha(null);
    setError("");
    setNotice("");
  }

  async function retryLoad() {
    if (!session) return;
    setError("");
    await loadContentFromRepo(session, contentSha);
  }

  function updateRecords(path: CollectionPath, records: CmsRecord[]) {
    setContent(current => current ? updateCollection(current, path, records) : current);
    setNotice("");
    setError("");
  }

  function updateRecord(path: CollectionPath, recordId: string, field: string, value: string) {
    if (!content) return;
    const records = getCollection(content, path).map(record =>
      record.id === recordId ? { ...record, [field]: value } : record,
    );
    updateRecords(path, records);
  }

  function addRecord(definition: CollectionDefinition) {
    if (!content) return;
    updateRecords(definition.path, [
      ...getCollection(content, definition.path),
      emptyRecord(definition),
    ]);
  }

  function addObjectiveRecord(definition: CollectionDefinition, type: "Visi" | "Misi") {
    if (!content) return;
    updateRecords(definition.path, [
      ...getCollection(content, definition.path),
      { ...emptyRecord(definition), type },
    ]);
  }

  function removeRecord(definition: CollectionDefinition, record: CmsRecord) {
    const recordLabel = record.title || record.name || record.text || definition.label;
    if (!content || !window.confirm(`Hapus "${recordLabel.slice(0, 80)}"?`)) {
      return;
    }
    updateRecords(
      definition.path,
      getCollection(content, definition.path).filter(item => item.id !== record.id),
    );
  }

  function updateSiteField(key: SiteField, value: string) {
    setContent(current =>
      current ? { ...current, site: { ...current.site, [key]: value } } : current,
    );
    setNotice("");
    setError("");
  }

  function updatePageText(recordId: string, value: string) {
    setContent(current => current ? {
      ...current,
      pageText: current.pageText.map(record =>
        record.id === recordId ? { ...record, text: value } : record,
      ),
    } : current);
    setNotice("");
    setError("");
  }

  async function uploadImage(
    definition: CollectionDefinition,
    record: CmsRecord,
    field: EditorField,
    file: File,
  ) {
    setError("");
    setNotice("");
    const isVideo = field.type === "video";
    const allowedTypes = isVideo
      ? ["video/mp4", "video/webm"]
      : ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError(isVideo ? "Pilih video berformat MP4 atau WebM." : "Pilih foto berformat JPG, PNG, atau WebP.");
      return;
    }
    const maximumSize = isVideo ? 20 * 1024 * 1024 : 4 * 1024 * 1024;
    if (file.size > maximumSize) {
      setError(isVideo ? "Ukuran video maksimal 20 MB." : "Ukuran foto maksimal 4 MB.");
      return;
    }

    const uploadKey = `${record.id}:${field.key}`;
    setUploading(uploadKey);
    try {
      const dataUrl = await readDataUrl(file);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const fileName = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const url = await commitUpload(session!, fileName, dataUrl);
      updateRecord(definition.path, record.id, field.key, url);
      setNotice("Foto berhasil diunggah ke repo. Simpan perubahan untuk mempublish.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Foto gagal diunggah.");
    } finally {
      setUploading("");
    }
  }

  async function uploadSiteImage(field: SiteField, file: File) {
    setError("");
    setNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Pilih foto berformat JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Ukuran foto maksimal 4 MB.");
      return;
    }

    setUploading(`site:${field}`);
    try {
      const dataUrl = await readDataUrl(file);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const fileName = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const url = await commitUpload(session!, fileName, dataUrl);
      updateSiteField(field, url);
      setNotice("Foto berhasil diunggah ke repo. Simpan perubahan untuk mempublish.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Foto gagal diunggah.");
    } finally {
      setUploading("");
    }
  }

  async function saveContent() {
    if (!session) {
      setError("Sesi login tidak valid. Login ulang.");
      return;
    }
    if (!content || !contentSha) {
      setError("Konten belum dimuat dari repo atau belum ada. Tidak ada yang disimpan untuk mencegah kehilangan data.");
      return;
    }
    if (uploading) {
      setError("Tunggu sampai unggahan foto selesai sebelum menyimpan.");
      return;
    }
    if (!content || !isSiteContent(content)) {
      setError("Data konten tidak valid dan tidak dapat disimpan.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const newSha = await commitContentFile(session, content, contentSha, contentPath);
      setContentSha(newSha);
      setNotice("Perubahan berhasil di-commit ke repo. GitHub Pages sedang membangun (biasanya ~1 menit) lalu tampil untuk semua pengunjung.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Perubahan konten gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  const selectedDefinition = collectionDefinitions.find(item => item.path === activeTab);
  const siteGroups = siteFieldDefinitions.reduce<Record<string, typeof siteFieldDefinitions>>(
    (groups, field) => {
      groups[field.group] = [...(groups[field.group] || [])];
      return groups;
    },
    {},
  );

  return (
    <section id="page-admin" className="page-view hidden min-h-[70vh] bg-slate-50">
      <div className="page-heading text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">
            Area terbatas (GitHub Pages)
          </span>
          <h1 className="mt-2 text-3xl font-extrabold">Panel Admin Yayasan</h1>
          <p>Simpan perubahan langsung ke repositori GitHub (commit). Situs publik berubah setelah GitHub Pages membangun ulang.</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            {notice}
          </p>
        )}

        {checkingSession ? (
          <div className="rounded-3xl bg-white p-8 text-center text-slate-600 shadow-sm">
            Memeriksa sesi admin…
          </div>
        ) : !authed ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-xl text-emeraldDeep">
              <i className="fa-solid fa-lock" aria-hidden="true"></i>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Login Admin</h2>
            <p className="mt-2 text-sm text-slate-600">
              Masukkan username dan kata sandi admin yang Anda atur di kode (ADMIN_USERNAME / ADMIN_PASSWORD).
            </p>
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block text-sm font-bold text-slate-700">
                Username
                <input autoComplete="username" name="username" required placeholder="admin" className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Kata sandi
                <input autoComplete="current-password" name="password" type="password" required className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <button type="submit" className="w-full rounded-xl bg-emeraldDeep px-5 py-3 font-bold text-white transition hover:bg-emeraldPrimary">
                Masuk
              </button>
            </form>
            <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              Setelah login, hubungkan GitHub (token) agar perubahan bisa disimpan dan dipublikasikan.
            </p>
          </div>
        ) : !session ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-xl text-emeraldDeep">
              <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Hubungkan GitHub</h2>
            <p className="mt-2 text-sm text-slate-600">
              Masukkan token GitHub (scope <code className="font-bold">repo</code>), username GitHub (owner), repositori, dan branch untuk menyimpan perubahan.
            </p>
            <form onSubmit={connectGitHub} className="mt-6 space-y-4">
              <label className="block text-sm font-bold text-slate-700">
                Token GitHub
                <input autoComplete="off" name="token" type="password" required placeholder="ghp_..." className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Username GitHub (owner)
                <input autoComplete="off" name="owner" required placeholder="username-anda" className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Repositori
                <input autoComplete="off" name="repo" defaultValue="yayasanHusainimaryam-github" className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Branch
                <input autoComplete="off" name="branch" defaultValue={DEFAULT_BRANCH} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
              <button type="submit" className="w-full rounded-xl bg-emeraldDeep px-5 py-3 font-bold text-white transition hover:bg-emeraldPrimary">
                Hubungkan & Muat Konten
              </button>
            </form>
            <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              Buat token di GitHub: Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic), centang{" "}
              <code className="font-bold">repo</code>. Token disimpan di browser Anda (sessionStorage).
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Kelola Konten Website</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Repo: <code className="font-bold">{session.owner}/{session.repo}</code> ({session.branch}). Simpan = commit.
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={saveContent} disabled={saving || loadingContent || Boolean(uploading) || !content} className="rounded-xl bg-emeraldDeep px-4 py-2.5 text-sm font-bold text-white hover:bg-emeraldPrimary disabled:cursor-not-allowed disabled:opacity-60">
                  {saving ? "Menyimpan…" : "Simpan perubahan"}
                </button>
                <button type="button" onClick={handleLogout} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                  Keluar
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <label htmlFor="admin-section" className="block text-sm font-bold text-slate-800">
                Langkah 1: Pilih bagian website yang ingin diubah
              </label>
              <select id="admin-section" value={activeTab} onChange={event => { if (isAdminTab(event.target.value)) setActiveTab(event.target.value); }} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100">
                {collectionDefinitions.map(definition => (
                  <option key={definition.path} value={definition.path}>{definition.label}</option>
                ))}
                <option value="pageText">Teks seluruh halaman</option>
                <option value="site">Informasi utama website</option>
              </select>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Langkah 2: ubah data pada formulir, lalu tekan “Simpan perubahan”. Setelah commit, tunggu GitHub Pages membangun ulang.
              </p>
            </div>

            {loadingContent ? (
              <div className="rounded-3xl bg-white p-8 text-center text-slate-600 shadow-sm">
                Memuat konten…
              </div>
            ) : !content ? (
              <div className="rounded-3xl border border-red-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-extrabold text-red-700">Konten belum bisa dimuat</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{error || "Coba muat ulang atau periksa koneksi GitHub."}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={retryLoad} className="rounded-xl bg-emeraldDeep px-4 py-2.5 text-sm font-bold text-white hover:bg-emeraldPrimary disabled:cursor-not-allowed disabled:opacity-60">
                    Coba lagi
                  </button>
                  <button type="button" onClick={handleLogout} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                    Ganti koneksi GitHub
                  </button>
                </div>
              </div>
            ) : selectedDefinition ? (
              selectedDefinition.path.startsWith("objectives.") ? (
                <ObjectiveEditor
                  content={content}
                  definition={selectedDefinition}
                  uploading={uploading}
                  onSiteFieldChange={updateSiteField}
                  onAddType={type => addObjectiveRecord(selectedDefinition, type)}
                  onAdd={() => addRecord(selectedDefinition)}
                  onChange={(record, field, value) => updateRecord(selectedDefinition.path, record.id, field, value)}
                  onRemove={record => removeRecord(selectedDefinition, record)}
                  onUpload={(record, field, file) => uploadImage(selectedDefinition, record, field, file)}
                />
              ) : (
                <CollectionEditor
                  content={content}
                  definition={selectedDefinition}
                  uploading={uploading}
                  onAdd={() => addRecord(selectedDefinition)}
                  onChange={(record, field, value) => updateRecord(selectedDefinition.path, record.id, field, value)}
                  onRemove={record => removeRecord(selectedDefinition, record)}
                  onUpload={(record, field, file) => uploadImage(selectedDefinition, record, field, file)}
                />
              )
            ) : activeTab === "pageText" ? (
              <StaticPageTextEditor records={content.pageText} onChange={updatePageText} />
            ) : (
              <div className="space-y-5">
                {Object.entries(siteGroups).map(([group, fields]) => (
                  <section key={group} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    <h3 className="mb-5 text-lg font-extrabold text-slate-900">{group}</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      {fields.map(field => field.type === "image" ? (
                        <SiteImageField key={field.key} field={field} value={content.site[field.key]} uploading={uploading === `site:${field.key}`} uploadDisabled={Boolean(uploading)} onChange={value => updateSiteField(field.key, value)} onUpload={file => uploadSiteImage(field.key, file)} />
                      ) : (
                        <label key={field.key} className="block text-sm font-bold text-slate-700">
                          {field.label}
                          {field.type === "textarea" ? (
                            <textarea rows={3} value={content.site[field.key]} onChange={event => updateSiteField(field.key, event.target.value)} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
                          ) : (
                            <input value={content.site[field.key]} onChange={event => updateSiteField(field.key, event.target.value)} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
                          )}
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

interface ObjectiveEditorProps {
  content: SiteContent;
  definition: CollectionDefinition;
  uploading: string;
  onSiteFieldChange: (key: SiteField, value: string) => void;
  onAddType: (type: "Visi" | "Misi") => void;
  onAdd: () => void;
  onChange: (record: CmsRecord, field: string, value: string) => void;
  onRemove: (record: CmsRecord) => void;
  onUpload: (record: CmsRecord, field: EditorField, file: File) => void;
}

function ObjectiveEditor({ content, definition, uploading, onSiteFieldChange, onAddType, onAdd, onChange, onRemove, onUpload }: ObjectiveEditorProps) {
  const unit = definition.path.replace("objectives.", "") as keyof typeof objectiveSiteFields;
  const fields = objectiveSiteFields[unit]
    .map(key => siteFieldDefinitions.find(field => field.key === key))
    .filter((field): field is SiteFieldDefinition => Boolean(field));

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h3 className="text-xl font-extrabold text-slate-900">Visi & misi {unit === "yayasan" ? "yayasan" : unit.toUpperCase()}</h3>
        <p className="mt-1 text-sm text-slate-600">Teks berikut sudah tampil di halaman. Cukup ubah isinya tanpa membuat entri baru.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => onAddType("Visi")} className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emeraldDeep hover:bg-emerald-100">
            <i className="fa-solid fa-plus mr-2" aria-hidden="true"></i>Tambah poin visi
          </button>
          <button type="button" onClick={() => onAddType("Misi")} className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emeraldDeep hover:bg-emerald-100">
            <i className="fa-solid fa-plus mr-2" aria-hidden="true"></i>Tambah poin misi
          </button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {fields.map(field => (
            <div key={field.key} className="block text-sm font-bold text-slate-700">
              <label htmlFor={`objective-${field.key}`}>{field.label}</label>
              <textarea id={`objective-${field.key}`} rows={3} value={content.site[field.key]} onChange={event => onSiteFieldChange(field.key, event.target.value)} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
              <button type="button" onClick={() => { if (window.confirm(`Hapus poin "${field.label}"?`)) onSiteFieldChange(field.key, ""); }} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50">
                <i className="fa-solid fa-trash" aria-hidden="true"></i>Hapus poin
              </button>
            </div>
          ))}
        </div>
      </section>

      <CollectionEditor content={content} definition={definition} uploading={uploading} onAdd={onAdd} onChange={onChange} onRemove={onRemove} onUpload={onUpload} />
    </div>
  );
}

interface SiteImageFieldProps {
  field: SiteFieldDefinition;
  value: string;
  uploading: boolean;
  uploadDisabled: boolean;
  onChange: (value: string) => void;
  onUpload: (file: File) => void;
}

function SiteImageField({ field, value, uploading, uploadDisabled, onChange, onUpload }: SiteImageFieldProps) {
  const [selectedPreview, setSelectedPreview] = useState("");
  useEffect(() => { if (!selectedPreview) return; return () => URL.revokeObjectURL(selectedPreview); }, [selectedPreview]);
  useEffect(() => { setSelectedPreview(""); }, [value]);

  const imagePreview = selectedPreview || previewUrl(value);
  return (
    <div className="space-y-2">
      <span className="block text-sm font-bold text-slate-700">{field.label}</span>
      {imagePreview && <img src={imagePreview} alt={`Pratinjau ${field.label.toLowerCase()}`} className="aspect-video w-full max-w-sm rounded-xl border border-slate-200 object-cover" />}
      <label className="block text-xs font-semibold text-slate-600">
        Alamat foto online (opsional)
        <input value={value} onChange={event => onChange(event.target.value)} aria-label={`${field.label} URL`} placeholder="https://..." className="mt-1.5 w-full rounded-xl border px-4 py-3 text-sm font-normal" />
      </label>
      <p className="text-xs text-slate-500">Atau pilih foto dari perangkat. JPG, PNG, atau WebP, maksimal 4 MB. Foto di-commit ke repo.</p>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
        <i className="fa-solid fa-upload" aria-hidden="true"></i>
        {uploading ? "Mengunggah…" : "Pilih foto JPG, PNG, atau WebP"}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadDisabled} onChange={(event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (file) { setSelectedPreview(URL.createObjectURL(file)); onUpload(file); } event.target.value = ""; }} className="sr-only" />
      </label>
    </div>
  );
}

interface CollectionEditorProps {
  content: SiteContent;
  definition: CollectionDefinition;
  uploading: string;
  onAdd: () => void;
  onChange: (record: CmsRecord, field: string, value: string) => void;
  onRemove: (record: CmsRecord) => void;
  onUpload: (record: CmsRecord, field: EditorField, file: File) => void;
}

function CollectionEditor({ content, definition, uploading, onAdd, onChange, onRemove, onUpload }: CollectionEditorProps) {
  const records = getCollection(content, definition.path);

  function editRecord(recordId: string) {
    const recordElement = document.getElementById(`admin-record-${recordId}`);
    const firstField = recordElement?.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input:not([type='file']), textarea, select");
    firstField?.focus();
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900">{definition.label}</h3>
          <p className="mt-1 text-sm text-slate-600">{records.length} data. Ubah kolom yang diperlukan, lalu simpan.</p>
        </div>
        <button type="button" onClick={onAdd} className="self-start rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emeraldDeep hover:bg-emerald-50">
          <i className="fa-solid fa-plus mr-2" aria-hidden="true"></i>Tambah data
        </button>
      </div>

      {records.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Belum ada data. Pilih “Tambah data” untuk membuat entri.</p>
      )}

      {records.map((record, index) => (
        <article key={record.id} id={`admin-record-${record.id}`} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h4 className="font-extrabold text-slate-900">
              {record.title || record.name || (record.type ? `${record.type} ${index + 1}` : `${definition.label} ${index + 1}`)}
            </h4>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => editRecord(record.id)} title="Edit data" aria-label={`Edit ${record.title || record.name || definition.label}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300">
                <i className="fa-solid fa-pencil" aria-hidden="true"></i>
              </button>
              <button type="button" onClick={() => onRemove(record)} title="Hapus data" aria-label={`Hapus ${record.title || record.name || definition.label}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300">
                <i className="fa-solid fa-trash" aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {definition.fields.map(field => (
              <RecordField key={field.key} record={record} field={field} uploading={uploading === `${record.id}:${field.key}`} uploadDisabled={Boolean(uploading)} onChange={value => onChange(record, field.key, value)} onUpload={file => onUpload(record, field, file)} />
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}

interface RecordFieldProps {
  record: CmsRecord;
  field: EditorField;
  uploading: boolean;
  uploadDisabled: boolean;
  onChange: (value: string) => void;
  onUpload: (file: File) => void;
}

function RecordField({ record, field, uploading, uploadDisabled, onChange, onUpload }: RecordFieldProps) {
  const value = record[field.key] || "";
  const [selectedPreview, setSelectedPreview] = useState("");
  useEffect(() => { if (!selectedPreview) return; return () => URL.revokeObjectURL(selectedPreview); }, [selectedPreview]);
  useEffect(() => { setSelectedPreview(""); }, [value]);

  const label = <span className="block text-sm font-bold text-slate-700">{field.label}</span>;

  if (field.type === "image") {
    const imagePreview = selectedPreview || previewUrl(value);
    return (
      <div className="space-y-2">
        {label}
        {imagePreview && <img src={imagePreview} alt={`Pratinjau ${field.label.toLowerCase()}`} className={`w-full rounded-xl border border-slate-200 object-cover ${field.key === "photo" ? "aspect-square max-w-48" : "aspect-video max-w-sm"}`} />}
        <label className="block text-xs font-semibold text-slate-600">
          Alamat foto online (opsional)
          <input value={value} onChange={event => onChange(event.target.value)} aria-label={`${field.label} URL`} placeholder="https://..." className="mt-1.5 w-full rounded-xl border px-4 py-3 text-sm font-normal" />
        </label>
        <p className="text-xs text-slate-500">Atau pilih foto dari perangkat. JPG, PNG, atau WebP, maksimal 4 MB. Foto di-commit ke repo.</p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <i className="fa-solid fa-upload" aria-hidden="true"></i>
          {uploading ? "Mengunggah…" : "Pilih foto JPG, PNG, atau WebP"}
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadDisabled} onChange={(event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (file) { setSelectedPreview(URL.createObjectURL(file)); onUpload(file); } event.target.value = ""; }} className="sr-only" />
        </label>
      </div>
    );
  }

  if (field.type === "video") {
    const videoPreview = previewUrl(value);
    return (
      <div className="space-y-2">
        {label}
        {videoPreview && <video src={videoPreview} controls muted className="aspect-video w-full max-w-sm rounded-xl border border-slate-200 bg-slate-950 object-cover" />}
        <label className="block text-xs font-semibold text-slate-600">
          Alamat video online (opsional)
          <input value={value} onChange={event => onChange(event.target.value)} aria-label={`${field.label} URL`} placeholder="https://...video.mp4" className="mt-1.5 w-full rounded-xl border px-4 py-3 text-sm font-normal" />
        </label>
        <p className="text-xs text-slate-500">Atau unggah video MP4/WebM maksimal 20 MB. Video di-commit ke repo.</p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <i className="fa-solid fa-video mr-1" aria-hidden="true"></i>
          {uploading ? "Mengunggah…" : "Pilih video MP4 atau WebM"}
          <input type="file" accept="video/mp4,video/webm" disabled={uploadDisabled} onChange={(event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ""; }} className="sr-only" />
        </label>
      </div>
    );
  }

  return (
    <label className="block text-sm font-bold text-slate-700">
      {field.label}
      {field.type === "select" ? (
        <select value={value} onChange={event => onChange(event.target.value)} className="mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-normal">
          {(field.options || []).map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea rows={3} value={value} onChange={event => onChange(event.target.value)} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
      ) : (
        <input value={value} onChange={event => onChange(event.target.value)} className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
      )}
    </label>
  );
}

function isAdminTab(value: string): value is AdminTab {
  return value === "site" || value === "pageText" || collectionDefinitions.some(item => item.path === value);
}

function StaticPageTextEditor({ records, onChange }: { records: CmsRecord[]; onChange: (recordId: string, value: string) => void }) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredRecords = records.filter(record =>
    `${record.page} ${record.label} ${record.text}`.toLocaleLowerCase().includes(normalizedSearch),
  );
  const groupedRecords = filteredRecords.reduce<Record<string, CmsRecord[]>>((groups, record) => {
    groups[record.page] = [...(groups[record.page] || []), record];
    return groups;
  }, {});

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-xl font-extrabold text-slate-900">Teks seluruh halaman</h3>
        <p className="mt-1 text-sm text-slate-600">
          Cari tulisan yang ingin diubah, edit isinya, lalu tekan “Simpan perubahan”.
        </p>
        <label className="mt-4 block text-sm font-bold text-slate-700">
          Cari teks atau halaman
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Contoh: PPDB, alamat, kegiatan..." className="mt-1.5 w-full rounded-xl border px-4 py-3 font-normal" />
        </label>
        <p className="mt-2 text-xs text-slate-500">{filteredRecords.length} dari {records.length} teks ditampilkan.</p>
      </div>

      {Object.entries(groupedRecords).map(([page, pageRecords], index) => (
        <details key={page} open={Boolean(normalizedSearch) || index === 0} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <summary className="cursor-pointer px-5 py-4 font-extrabold text-slate-900">
            {page} <span className="text-sm font-semibold text-slate-500">({pageRecords.length})</span>
          </summary>
          <div className="grid gap-4 border-t border-slate-100 p-5 md:grid-cols-2">
            {pageRecords.map(record => (
              <label key={record.id} className="block text-sm font-bold text-slate-700">
                <span className="mb-1.5 block">{record.label}</span>
                <textarea rows={Math.min(5, Math.max(2, Math.ceil(record.text.length / 90)))} value={record.text} onChange={event => onChange(record.id, event.target.value)} className="w-full rounded-xl border px-4 py-3 font-normal" />
              </label>
            ))}
          </div>
        </details>
      ))}

      {filteredRecords.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Tidak ada teks yang cocok dengan pencarian.</p>
      )}
    </section>
  );
}
