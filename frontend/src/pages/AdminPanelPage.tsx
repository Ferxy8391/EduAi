import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent
} from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Alert } from "../components/Alert";
import { Brand } from "../components/Brand";
import { Spinner } from "../components/Spinner";
import {
  englishLevels,
  type AdminUser,
  type AdminUserUpdate,
  type AdminSummary,
  type CreateStudentInput,
  type EnglishLevel,
  type UserRole
} from "../types/auth";

const levelNames: Record<EnglishLevel, string> = {
  A1: "A1 - Başlangıç",
  A2: "A2 - Temel",
  B1: "B1 - Orta",
  B2: "B2 - Orta Üstü",
  C1: "C1 - İleri",
  C2: "C2 - Yetkin"
};

interface EditForm {
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  role: UserRole;
  isActive: boolean;
}

interface AdminPanelPageProps {
  initialCreate?: boolean;
  initialStatus?: "all" | "active" | "inactive";
}

export function AdminPanelPage({
  initialCreate = false,
  initialStatus = "all"
}: AdminPanelPageProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >(initialStatus);
  const [roleFilter, setRoleFilter] = useState<
    "all" | "user" | "admin"
  >("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [createOpen, setCreateOpen] = useState(initialCreate);
  const [createForm, setCreateForm] = useState<CreateStudentInput>({
    fullName: "",
    email: "",
    englishLevel: "A1"
  });
  const [temporaryPassword, setTemporaryPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminApi.listUsers(
        activeSearch,
        page,
        20,
        statusFilter,
        roleFilter
      );
      setUsers(response.users);
      setTotalPages(Math.max(1, response.pagination.totalPages));
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Kullanıcı listesi yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }, [activeSearch, page, statusFilter, roleFilter]);

  const loadSummary = useCallback(async () => {
    try {
      const response = await adminApi.getSummary();
      setSummary(response.summary);
    } catch {
      setError("Özet istatistikler yüklenemedi.");
    }
  }, []);

  useEffect(() => {
    void loadUsers();
    void loadSummary();
  }, [loadUsers, loadSummary]);

  const currentAdminId = user?.id;
  const isEditingSelf = useMemo(
    () => editingUser?.id === currentAdminId,
    [editingUser, currentAdminId]
  );

  function openEditor(selectedUser: AdminUser) {
    setEditingUser(selectedUser);
    setEditForm({
      fullName: selectedUser.fullName,
      email: selectedUser.email,
      englishLevel: selectedUser.englishLevel,
      role: selectedUser.role,
      isActive: selectedUser.isActive
    });
    setError("");
    setSuccess("");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser || !editForm) {
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const update: AdminUserUpdate = {
      fullName: editForm.fullName.trim(),
      email: editForm.email.trim(),
      englishLevel: editForm.englishLevel,
      role: editForm.role,
      isActive: editForm.isActive
    };

    try {
      await adminApi.updateUser(editingUser.id, update);
      setSuccess("Kullanıcı bilgileri güncellendi.");
      setEditingUser(null);
      setEditForm(null);
      await loadUsers();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Kullanıcı güncellenemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(selectedUser: AdminUser) {
    if (
      !window.confirm(
        `${selectedUser.fullName} kullanıcısını kalıcı olarak silmek istiyor musunuz?`
      )
    ) {
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await adminApi.deleteUser(selectedUser.id);
      setSuccess("Kullanıcı silindi.");
      await loadUsers();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Kullanıcı silinemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const result = await adminApi.createStudent(createForm);
      setCreateOpen(false);
      setCreateForm({ fullName: "", email: "", englishLevel: "A1" });
      setTemporaryPassword(result.temporaryPassword);
      setSuccess("Yeni öğrenci hesabı oluşturuldu.");
      await loadUsers();
      await loadSummary();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Öğrenci hesabı oluşturulamadı."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(selectedUser: AdminUser) {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const result = await adminApi.resetPassword(selectedUser.id);
      setTemporaryPassword(result.temporaryPassword);
      setSuccess("Geçici şifre oluşturuldu.");
      await loadUsers();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Şifre sıfırlanamadı."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setError("Çıkış yapılamadı.");
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setActiveSearch(search);
  }

  return (
    <>
      <section className="admin-content">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Yönetici kontrol paneli</span>
            <h1>Kullanıcı yönetimi</h1>
            <p>Kayıtlı kullanıcıları görüntüleyin, düzenleyin veya pasif hale getirin.</p>
          </div>
          <span className="role-pill">Admin</span>
        </div>

        {summary && (
          <div className="stats-grid">
            <article className="stat-card"><span className="stat-card__label">Toplam öğrenci</span><strong className="stat-card__value">{summary.students}</strong></article>
            <article className="stat-card"><span className="stat-card__label">Aktif hesap</span><strong className="stat-card__value">{summary.active}</strong></article>
            <article className="stat-card"><span className="stat-card__label">Pasif hesap</span><strong className="stat-card__value">{summary.inactive}</strong></article>
          </div>
        )}

        {error && <Alert>{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}

        <div className="panel-card toolbar">
          <form onSubmit={handleSearch}>
            <label>
              <span>Kullanıcı ara</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Ad veya e-posta..."
              />
            </label>
            <button className="primary-button" type="submit">
              Ara
            </button>
          </form>
          <div className="filter-row">
            <label>
              <span>Hesap durumu</span>
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as "all" | "active" | "inactive"
                  )
                }
              >
                <option value="all">Tümü</option>
                <option value="active">Aktif</option>
                <option value="inactive">Pasif</option>
              </select>
            </label>
            <label>
              <span>Rol</span>
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(
                    event.target.value as "all" | "user" | "admin"
                  )
                }
              >
                <option value="all">Tümü</option>
                <option value="user">Öğrenci</option>
                <option value="admin">Yönetici</option>
              </select>
            </label>
            <button
              className="secondary-button"
              type="button"
              onClick={() => setCreateOpen(true)}
            >
              Yeni öğrenci hesabı
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => void adminApi.exportCsv()}
            >
              CSV dışa aktar
            </button>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty"><Spinner /><strong>Yükleniyor...</strong></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Kullanıcı</th>
                    <th>Seviye</th>
                    <th>Rol</th>
                    <th>Durum</th>
                    <th>Son giriş</th>
                    <th>Tamamlanan ders</th>
                    <th>Test başarı</th>
                    <th>Oluşturma</th>
                    <th>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((selectedUser) => (
                    <tr key={selectedUser.id}>
                      <td data-label="Kullanıcı">
                        <strong>{selectedUser.fullName}</strong>
                        <span>{selectedUser.email}</span>
                      </td>
                      <td data-label="Seviye">{selectedUser.englishLevel}</td>
                      <td data-label="Rol">
                        <span className={`role-chip role-chip--${selectedUser.role}`}>
                          {selectedUser.role === "admin" ? "Yönetici" : "Kullanıcı"}
                        </span>
                      </td>
                      <td data-label="Durum">
                        <span className={selectedUser.isActive ? "status-active" : "status-inactive"}>
                          {selectedUser.isActive ? "Aktif" : "Pasif"}
                        </span>
                      </td>
                      <td data-label="Son giriş">
                        {selectedUser.lastLoginAt
                          ? new Date(selectedUser.lastLoginAt).toLocaleString("tr-TR")
                          : "Henüz giriş yok"}
                      </td>
                      <td data-label="Tamamlanan ders">
                        {selectedUser.completedLessons}
                      </td>
                      <td data-label="Test başarı">
                        {selectedUser.testCount > 0
                          ? `%${selectedUser.testAverage}`
                          : "Test yok"}
                      </td>
                      <td data-label="Oluşturma">
                        {new Date(selectedUser.createdAt).toLocaleDateString("tr-TR")}
                      </td>
                      <td data-label="İşlemler">
                        <div className="table-actions">
                          <button
                            className="table-action"
                            type="button"
                            onClick={() =>
                              navigate(`/admin/users/${selectedUser.id}`)
                            }
                          >
                            Detay
                          </button>
                          <button
                            className="table-action"
                            type="button"
                            onClick={() => openEditor(selectedUser)}
                            disabled={submitting}
                          >
                            Düzenle
                          </button>
                          <button
                            className="table-action"
                            type="button"
                            onClick={() => void handleReset(selectedUser)}
                            disabled={
                              submitting ||
                              selectedUser.role === "admin"
                            }
                          >
                            Şifre sıfırla
                          </button>
                          <button
                            className="table-action danger"
                            type="button"
                            onClick={() => handleDelete(selectedUser)}
                            disabled={submitting || selectedUser.id === currentAdminId}
                          >
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {users.length === 0 && (
              <div className="empty-state">Kullanıcı bulunamadı.</div>
            )}

            <div className="pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Önceki
              </button>
              <span>{page} / {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Sonraki
              </button>
            </div>
          </>
        )}
      </section>

      {editingUser && editForm && (
        <div className="modal-backdrop" role="presentation">
          <section className="edit-modal" role="dialog" aria-modal="true">
            <div className="edit-modal__header">
              <div>
                <span className="eyebrow">Kullanıcı düzenleme</span>
                <h2>{editingUser.fullName}</h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => {
                  setEditingUser(null);
                  setEditForm(null);
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <label className="field">
                <span>Ad soyad</span>
                <input
                  value={editForm.fullName}
                  onChange={(event) =>
                    setEditForm({ ...editForm, fullName: event.target.value })
                  }
                />
              </label>

              <label className="field">
                <span>E-posta</span>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(event) =>
                    setEditForm({ ...editForm, email: event.target.value })
                  }
                />
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>İngilizce seviyesi</span>
                  <select
                    value={editForm.englishLevel}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        englishLevel: event.target.value as EnglishLevel
                      })
                    }
                  >
                    {englishLevels.map((level) => (
                      <option key={level} value={level}>
                        {levelNames[level]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Rol</span>
                  <select
                    value={editForm.role}
                    disabled={isEditingSelf}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        role: event.target.value as UserRole
                      })
                    }
                  >
                    <option value="user">Kullanıcı</option>
                    <option value="admin">Yönetici</option>
                  </select>
                </label>
              </div>

              <label className="toggle-field">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  disabled={isEditingSelf}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      isActive: event.target.checked
                    })
                  }
                />
                <span>Hesap aktif</span>
              </label>

              <button className="primary-button" type="submit" disabled={submitting}>
                {submitting ? <Spinner /> : null}
                {submitting ? "Kaydediliyor..." : "Değişiklikleri kaydet"}
              </button>
            </form>
          </section>
        </div>
      )}

      {createOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="edit-modal" role="dialog" aria-modal="true">
            <div className="edit-modal__header">
              <div>
                <span className="eyebrow">Yeni öğrenci hesabı</span>
                <h2>Hesap oluştur</h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setCreateOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <label className="field">
                <span>Ad soyad</span>
                <input
                  value={createForm.fullName}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      fullName: event.target.value
                    })
                  }
                />
              </label>
              <label className="field">
                <span>E-posta</span>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      email: event.target.value
                    })
                  }
                />
              </label>
              <label className="field">
                <span>İngilizce seviyesi</span>
                <select
                  value={createForm.englishLevel}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      englishLevel: event.target.value as EnglishLevel
                    })
                  }
                >
                  {englishLevels.map((level) => (
                    <option key={level} value={level}>
                      {levelNames[level]}
                    </option>
                  ))}
                </select>
              </label>
              <button className="primary-button" type="submit" disabled={submitting}>
                {submitting ? <Spinner /> : null}
                {submitting ? "Oluşturuluyor..." : "Hesap oluştur"}
              </button>
            </form>
          </section>
        </div>
      )}

      {temporaryPassword && (
        <div className="modal-backdrop" role="presentation">
          <section className="edit-modal temporary-password-modal" role="dialog" aria-modal="true">
            <span className="eyebrow">Tek seferlik güvenli şifre</span>
            <h2>Geçici şifre oluşturuldu</h2>
            <p>
              Bu şifre yalnızca şimdi gösterilir. Öğrenci ilk girişte şifresini değiştirmelidir.
            </p>
            <div className="temporary-password">
              <code>{temporaryPassword}</code>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(temporaryPassword)}
              >
                Kopyala
              </button>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={() => setTemporaryPassword("")}
            >
              Şifreyi gördüm, kapat
            </button>
          </section>
        </div>
      )}
    </>
  );
}
