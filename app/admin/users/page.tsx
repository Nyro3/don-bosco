"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getProfiles, type Profile, type Role } from "../../../lib/profiles";

type Filter = Role | "all";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "customer", label: "العملاء" },
  { key: "admin", label: "الأدمن" },
];

export default function AdminUsersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setProfiles(await getProfiles());
      setError("");
    } catch (e) {
      setError("فشل تحميل الحسابات: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const count = (f: Filter) =>
    f === "all" ? profiles.length : profiles.filter((p) => p.role === f).length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return profiles.filter(
      (p) =>
        (filter === "all" || p.role === filter) &&
        (term === "" ||
          (p.full_name ?? "").toLowerCase().includes(term) ||
          (p.email ?? "").toLowerCase().includes(term) ||
          (p.phone ?? "").includes(term))
    );
  }, [profiles, filter, q]);

  return (
    <>
      <h1 className="admin__title">الحسابات</h1>

      <div className="orders__bar">
        <div className="orders__filters" role="tablist" aria-label="تصفية الحسابات">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={`orders__filter ${filter === f.key ? "is-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} ({count(f.key)})
            </button>
          ))}
        </div>
        <button type="button" className="admin__out" onClick={load}>
          تحديث
        </button>
      </div>

      <input
        type="search"
        className="admin__input"
        style={{ marginBottom: 20 }}
        placeholder="ابحث بالاسم أو الإيميل أو الموبايل..."
        aria-label="بحث في الحسابات"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {error && <p className="admin__error">{error}</p>}

      {loading ? (
        <p className="admin__muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <p className="admin__muted">مفيش حسابات هنا.</p>
      ) : (
        <div className="orders__list">
          {shown.map((p) => (
            <article key={p.id} className="admin__box order-card">
              <header className="order-card__head">
                <div className="order-card__who">
                  <strong className="order-card__name">{p.full_name || "من غير اسم"}</strong>
                  <span className="admin__muted">
                    انضم{" "}
                    {new Date(p.created_at).toLocaleDateString("ar-EG", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <span className={`order-card__status ${p.role === "admin" ? "is-new" : "is-done"}`}>
                  {p.role === "admin" ? "أدمن" : "عميل"}
                </span>
              </header>

              <p className="order-card__contact">
                {p.email && (
                  <a href={`mailto:${p.email}`} dir="ltr">{p.email}</a>
                )}
                {p.phone && (
                  <a href={`tel:${p.phone}`} dir="ltr">{p.phone}</a>
                )}
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
