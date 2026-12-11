import { useState } from "react";
import { aiApi, apiError, authApi } from "../services/api";

const currentYear = new Date().getFullYear();

const SAMPLE_PROMPT =
  "Buku Clean Code karya Robert C. Martin terbit tahun 2008 tentang praktik terbaik penulisan kode software.";

function FormTambahBuku({ onTambah }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(authApi.getToken()),
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiDraftMeta, setAiDraftMeta] = useState(null);

  async function handleLogin(event) {
    event.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      await authApi.login(username, password);
      setIsAuthenticated(true);
      setPassword("");
    } catch (err) {
      setAuthError(apiError(err));
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    authApi.clearToken();
    setIsAuthenticated(false);
    setAiDraftMeta(null);
    setAiError("");
  }

  async function handleGenerateDraft() {
    setAiError("");
    setAiDraftMeta(null);

    if (aiInput.trim().length < 5) {
      setAiError("Masukkan minimal 5 karakter deskripsi buku terlebih dahulu.");
      return;
    }

    setAiLoading(true);
    try {
      const result = await aiApi.parseBook(aiInput.trim());
      const draft = result.draft;

      setTitle(draft.title || "");
      setAuthor(draft.author || "");
      setYear(String(draft.year ?? ""));
      setCategory(draft.category || "Lainnya");
      setError("");
      setAiDraftMeta({
        warnings: result.warnings || [],
        usedFallback: Boolean(result.usedFallback),
        model: result.model || "gemini",
      });
    } catch (err) {
      if (err.response?.status === 401) {
        authApi.clearToken();
        setIsAuthenticated(false);
      }
      setAiError(apiError(err));
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || !author.trim()) {
      setError("Judul dan nama penulis tidak boleh hanya berisi spasi.");
      return;
    }
    onTambah(title.trim(), author.trim(), year, category);
  }

  return (
    <section className="data-panel form-panel">
      <div className="section-heading">
        <div>
          <h2>Informasi buku</h2>
          <p>Semua kolom wajib diisi. Anda dapat memakai draf AI lalu meninjau ulang.</p>
        </div>
        <span className="step-label">01 / KOLEKSI</span>
      </div>

      <div className="ai-assistant-box mb-4">
        <div className="ai-assistant-header">
          <div>
            <strong>Bantu Isi Draf dengan AI (Gemini)</strong>
            <p className="mb-0">
              Tempel teks bebas tentang buku. AI hanya mengisi draf form — data tidak
              disimpan sebelum Anda menekan tombol <em>Simpan buku</em>.
            </p>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={handleLogout}
            >
              Keluar sesi AI
            </button>
          )}
        </div>

        {!isAuthenticated ? (
          <form onSubmit={handleLogin} className="ai-login-form mt-3">
            <p className="ai-auth-hint mb-2">
              Endpoint <code>POST /api/ai/parse-book</code> diproteksi autentikasi.
              Masuk sebagai admin untuk menggunakan fitur AI.
            </p>
            {authError && (
              <div className="alert alert-danger py-2 mb-2" role="alert">
                {authError}
              </div>
            )}
            <div className="row g-2 align-items-end">
              <div className="col-sm-4">
                <label htmlFor="ai-username" className="form-label mb-1">
                  Username
                </label>
                <input
                  id="ai-username"
                  className="form-control form-control-sm"
                  placeholder="Masukkan username admin"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                />
              </div>
              <div className="col-sm-5">
                <label htmlFor="ai-password" className="form-label mb-1">
                  Password
                </label>
                <input
                  id="ai-password"
                  type="password"
                  className="form-control form-control-sm"
                  placeholder="Masukkan password admin"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <div className="col-sm-3">
                <button
                  type="submit"
                  className="btn btn-sm btn-primary w-100"
                  disabled={authLoading}
                >
                  {authLoading ? "Memverifikasi..." : "Masuk AI"}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-3">
            {aiError && (
              <div className="alert alert-danger py-2 mb-2" role="alert">
                {aiError}
              </div>
            )}
            {aiDraftMeta && (
              <div
                className={`alert ${
                  aiDraftMeta.usedFallback ? "alert-warning" : "alert-info"
                } py-2 mb-2`}
                role="status"
              >
                <strong>Draf AI siap ditinjau ({aiDraftMeta.model}).</strong>{" "}
                Periksa setiap kolom di bawah, ubah bila perlu, lalu klik{" "}
                <strong>Simpan buku</strong> untuk menyimpan ke database.
                {aiDraftMeta.warnings.length > 0 && (
                  <ul className="mb-0 mt-1 ps-3">
                    {aiDraftMeta.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <label htmlFor="ai-text" className="form-label mb-1">
              Teks deskripsi atau catatan buku
            </label>
            <textarea
              id="ai-text"
              className="form-control mb-2"
              rows="3"
              maxLength="1000"
              placeholder="Contoh: Buku Atomic Habits oleh James Clear tahun 2018 membahas kebiasaan baik..."
              value={aiInput}
              onChange={(event) => setAiInput(event.target.value)}
              disabled={aiLoading}
            />
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => setAiInput(SAMPLE_PROMPT)}
                disabled={aiLoading}
              >
                Isi contoh teks
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleGenerateDraft}
                disabled={aiLoading}
              >
                {aiLoading ? "Memproses draf AI..." : "Buat Draf AI"}
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        <div className="mb-4">
          <label htmlFor="title" className="form-label">
            Judul buku
          </label>
          <input
            id="title"
            className="form-control"
            placeholder="Contoh: Clean Code"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength="150"
          />
        </div>
        <div className="mb-4">
          <label htmlFor="author" className="form-label">
            Nama penulis
          </label>
          <input
            id="author"
            className="form-control"
            placeholder="Contoh: Robert C. Martin"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            required
            maxLength="120"
          />
        </div>
        <div className="row g-4">
          <div className="col-sm-6">
            <label htmlFor="year" className="form-label">
              Tahun terbit
            </label>
            <input
              id="year"
              type="number"
              className="form-control"
              placeholder="Contoh: 2024"
              min="1000"
              max={currentYear}
              value={year}
              onChange={(event) => setYear(event.target.value)}
              required
            />
          </div>
          <div className="col-sm-6">
            <label htmlFor="category" className="form-label">
              Kategori
            </label>
            <select
              id="category"
              className="form-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
            >
              <option value="" disabled>
                Pilih kategori
              </option>
              {[
                "Pemrograman",
                "Desain",
                "Fiksi",
                "Pengembangan diri",
                "Lainnya",
              ].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="form-hint">
          Buku baru hanya disimpan ke database setelah Anda menekan tombol{" "}
          <strong>Simpan buku</strong>.
        </p>
        <div className="form-actions">
          <a href="#katalog" className="btn btn-light">
            Batal
          </a>
          <button type="submit" className="btn btn-primary">
            Simpan buku
          </button>
        </div>
      </form>
    </section>
  );
}
export default FormTambahBuku;
