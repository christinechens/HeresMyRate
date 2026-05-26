import { useState, useEffect } from "react";
import { supabase } from "./supabase";

const TRAKTEER_LOGO = "/trakteer.png";

// ── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  "Rp " +
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const fmtRange = (min, max) => `${fmt(min)} – ${fmt(max)}`;

const NICHES = [
  { id: "finance", label: "Finance / Investasi", mult: 1.6, icon: "💹" },
  { id: "education", label: "Edukasi / E-learning", mult: 1.5, icon: "📚" },
  { id: "tech", label: "Tech / SaaS", mult: 1.5, icon: "💻" },
  { id: "health", label: "Kesehatan / Wellness", mult: 1.3, icon: "🌿" },
  { id: "beauty", label: "Beauty / Fashion", mult: 1.2, icon: "✨" },
  { id: "food", label: "Food / Travel", mult: 1.1, icon: "🍜" },
  { id: "lifestyle", label: "Lifestyle / Umum", mult: 1.0, icon: "🌟" },
];

const CONTENT_TYPES = [
  { id: "reel", label: "Instagram Reel", base: 1.3 },
  { id: "feed", label: "Feed Post (Foto)", base: 0.8 },
  { id: "story", label: "Story Set (5 slides)", base: 0.5 },
  { id: "tiktok", label: "TikTok Video", base: 1.2 },
  { id: "yt_short", label: "YouTube Short", base: 1.1 },
  { id: "yt_int", label: "YouTube Integration", base: 2.5 },
  { id: "ugc", label: "UGC Video (no post)", base: 0.9 },
];

const ADDONS = [
  { id: "excl30", label: "Eksklusivitas 30 hari", pct: 0.4 },
  { id: "excl90", label: "Eksklusivitas 90 hari", pct: 0.6 },
  { id: "usage", label: "Usage Rights (iklan)", pct: 0.35 },
  { id: "rush", label: "Rush Delivery <48 jam", pct: 0.25 },
  { id: "revision", label: "Revisi Tambahan", pct: 0.15 },
  { id: "crossig", label: "Cross-post Instagram", pct: 0.2 },
  { id: "crosstk", label: "Cross-post TikTok", pct: 0.2 },
  { id: "crossyt", label: "Cross-post YouTube", pct: 0.2 },
  { id: "whitelist", label: "Whitelisting / Boosting", pct: 0.4 },
];

const EXCLUSIVITY_OPTIONS = [
  { id: "none",   label: "Tidak ada eksklusivitas", pct: 0   },
  { id: "excl30", label: "Eksklusivitas 30 hari",   pct: 0.4 },
  { id: "excl90", label: "Eksklusivitas 90 hari",   pct: 0.6 },
];

const OTHER_ADDONS = ADDONS.filter(
  (a) => a.id !== "excl30" && a.id !== "excl90"
);

const STEPS = [
  "Platform",
  "Statistik",
  "Niche",
  "Konten",
  "Hasil",
  "PDF",
];

const FOLLOWER_TIERS = [
  { min: 0, max: 9999, label: "Nano", color: "#94a3b8" },
  { min: 10000, max: 99999, label: "Micro", color: "#6ee7b7" },
  { min: 100000, max: 499999, label: "Mid-tier", color: "#60a5fa" },
  { min: 500000, max: 999999, label: "Macro", color: "#c084fc" },
  { min: 1000000, max: Infinity, label: "Mega", color: "#fb923c" },
];

const getFollowerTier = (n) =>
  FOLLOWER_TIERS.find((t) => n >= t.min && n <= t.max) || FOLLOWER_TIERS[0];

const getERTier = (er) => {
  if (er >= 6) return { label: "Luar Biasa ✦✦", color: "#22c55e" };
  if (er >= 3) return { label: "Kuat ✦", color: "#84cc16" };
  if (er >= 1.5) return { label: "Rata-rata", color: "#eab308" };
  return { label: "Di Bawah Rata-rata", color: "#ef4444" };
};

// CPM base by platform in IDR
const BASE_CPM = { ig: 45000, tiktok: 35000 };

function calcBaseRate(platform, followers, avgViews, nicheMult) {
  const cpm = platform === "ig" ? BASE_CPM.ig : BASE_CPM.tiktok;
  const viewBased = (avgViews / 1000) * cpm;
  const followerBased = followers * 12;
  const base = (viewBased * 0.7 + followerBased * 0.3) * nicheMult;
  return base;
}

// ── components ───────────────────────────────────────────────────────────────

function ProgressBar({ step, total, onStepClick }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        {STEPS.map((s, i) => (
          <div
            key={s}
            onClick={() => i <= step && onStepClick(i)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              flex: 1,
              gap: 4,
              cursor: i <= step ? "pointer" : "default",
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: i <= step ? "#0284c7" : "#e5e5e5",
                color: i <= step ? "#ffffff" : "#a3a3a3",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 800,
                transition: "all 0.3s ease",
                border: i === step ? "2px solid #7dd3fc" : "2px solid transparent",
                boxShadow: i === step ? "0 0 0 4px rgba(125,211,252,0.3)" : i < step ? "0 2px 6px rgba(2,132,199,0.2)" : "none",
                transform: i < step ? "scale(0.95)" : "scale(1)",
              }}
            >
              {i < step ? "✓" : i + 1}
            </div>
            <span
              style={{
                fontSize: 9,
                color: i <= step ? "#0284c7" : "#a3a3a3",
                fontWeight: i === step ? 700 : 400,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                textDecoration: i < step ? "underline" : "none",
                textUnderlineOffset: 2,
              }}
            >
              {s}
            </span>
          </div>
        ))}
      </div>
      <div style={{ height: 3, background: "#f0f0f0", borderRadius: 99 }}>
        <div
          style={{
            height: "100%",
            width: `${(step / (total - 1)) * 100}%`,
            background: "linear-gradient(90deg, #7dd3fc, #38bdf8)",
            borderRadius: 99,
            transition: "width 0.5s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </div>
    </div>
  );
}

function Card({ children, style = {} }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e5e5",
        borderRadius: 16,
        padding: 20,
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function NumInput({ label, value, onChange, hint, prefix }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, color: "#525252", marginBottom: 6, fontWeight: 500 }}>
        {label}
      </label>
      {hint && (
        <p style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 6, marginTop: -2 }}>{hint}</p>
      )}
      <div style={{ position: "relative" }}>
        {prefix && (
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#a3a3a3", fontSize: 14 }}>
            {prefix}
          </span>
        )}
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0"
          value={value === 0 || value === "" ? "" : value}
          onChange={(e) => {
            // Strip anything non-numeric
            const raw = e.target.value.replace(/[^0-9]/g, "");
            if (raw === "") {
              onChange(0);
            } else {
              onChange(Number(raw));
            }
          }}
          onWheel={(e) => e.target.blur()}
          style={{
            width: "100%",
            background: "#ffffff",
            border: "1px solid #d4d4d4",
            borderRadius: 10,
            padding: prefix ? "12px 14px 12px 32px" : "12px 14px",
            color: "#0a0a0a",
            fontSize: 15,
            fontFamily: "inherit",
            outline: "none",
            boxSizing: "border-box",
            transition: "border-color 0.2s",
          }}
          onFocus={(e) => (e.target.style.borderColor = "#7dd3fc")}
          onBlur={(e) => (e.target.style.borderColor = "#d4d4d4")}
        />
      </div>
    </div>
  );
}

function TextInput({ label, value, onChange, placeholder, hint, type = "text" }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, color: "#525252", marginBottom: 6, fontWeight: 500 }}>
        {label}
      </label>
      {hint && (
        <p style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 6, marginTop: -2 }}>{hint}</p>
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%",
          background: "#ffffff",
          border: "1px solid #d4d4d4",
          borderRadius: 10,
          padding: "12px 14px",
          color: "#0a0a0a",
          fontSize: 15,
          fontFamily: "inherit",
          outline: "none",
          boxSizing: "border-box",
          transition: "border-color 0.2s",
        }}
        onFocus={(e) => (e.target.style.borderColor = "#7dd3fc")}
        onBlur={(e) => (e.target.style.borderColor = "#d4d4d4")}
      />
    </div>
  );
}

// ── STEPS ────────────────────────────────────────────────────────────────────

function StepPlatform({ data, setData }) {
  const opts = [
    { id: "ig", label: "Instagram", icon: "📸", desc: "Reels, Feed, Stories" },
    { id: "tiktok", label: "TikTok", icon: "🎵", desc: "Video, FYP reach" },
    { id: "both", label: "Keduanya", icon: "⚡", desc: "Multi-platform rate" },
  ];
  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6, color: "#0a0a0a" }}>
        Kamu aktif di platform mana?
      </h2>
      <p style={{ color: "#737373", fontSize: 14, marginBottom: 24 }}>
        Pilih platform utama kamu buat konten brand deal
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {opts.map((o) => (
          <div
            key={o.id}
            onClick={() => setData({ ...data, platform: o.id })}
            style={{
              padding: "16px 20px",
              borderRadius: 14,
              border: `2px solid ${data.platform === o.id ? "#7dd3fc" : "#e5e5e5"}`,
              background: data.platform === o.id ? "rgba(125,211,252,0.08)" : "#fafafa",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 16,
              transition: "all 0.2s",
            }}
          >
            <span style={{ fontSize: 28 }}>{o.icon}</span>
            <div>
              <div style={{ fontWeight: 700, color: data.platform === o.id ? "#0284c7" : "#0a0a0a", fontSize: 15 }}>{o.label}</div>
              <div style={{ fontSize: 12, color: "#a3a3a3" }}>{o.desc}</div>
            </div>
            {data.platform === o.id && (
              <div style={{ marginLeft: "auto", color: "#0284c7", fontWeight: 800 }}>✓</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StepStats({ data, setData }) {
  const needBoth = data.platform === "both";
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialPlatform, setTutorialPlatform] = useState(data.platform === "tiktok" ? "tiktok" : "ig");

  const er = data.igFollowers > 0
    ? (((data.igLikes + data.igComments + data.igShares + data.igSaves) / 10) / data.igFollowers) * 100
    : 0;
  const tkEr = data.tkFollowers > 0
    ? (((data.tkLikes + data.tkComments + data.tkShares + data.tkFavorites) / 10) / data.tkFollowers) * 100
    : 0;

  const igSteps = [
    { icon: "①", text: "Buka Instagram → tap foto profil kamu" },
    { icon: "②", text: "Tap ikon grafik 📊 di pojok kanan atas" },
    { icon: "③", text: "Scroll ke bawah → \"Konten yang kamu bagikan\"" },
    { icon: "④", text: "Pilih filter: Reels → 3 bulan terakhir" },
    { icon: "⑤", text: "Catat views, likes, komen, share, saves dari 10 postingan terakhir" },
    { icon: "⑥", text: "Jumlahkan semua, lalu bagi 10 → itu rata-ratamu" },
  ];

  const tkSteps = [
    { icon: "①", text: "Buka browser → pergi ke studio.tiktok.com" },
    { icon: "②", text: "Login dengan akun TikTok kamu" },
    { icon: "③", text: "Klik \"Analytics\" di sidebar kiri" },
    { icon: "④", text: "Pilih tab \"Content\" → kamu bisa lihat views, likes, komen, share per video" },
    { icon: "⑤", text: "Ambil 10 video terakhir, catat masing-masing angkanya" },
    { icon: "⑥", text: "Jumlahkan semua, bagi 10 → itu rata-ratamu" },
    { icon: "💡", text: "Tips cepat: klik \"Export Data\" di pojok kanan atas → buka di Excel → pakai =AVERAGE() per kolom" },
  ];

  const steps = tutorialPlatform === "ig" ? igSteps : tkSteps;

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6, color: "#0a0a0a" }}>
        Statistik akunmu
      </h2>
      <p style={{ color: "#737373", fontSize: 14, marginBottom: 16 }}>
        Masukkan rata-rata dari 10 postingan terakhir
      </p>

      {/* Tutorial toggle */}
      <div
        style={{
          marginBottom: 20,
          borderRadius: 12,
          border: "1px solid rgba(125,211,252,0.2)",
          background: "rgba(125,211,252,0.04)",
          overflow: "hidden",
        }}
      >
        <button
          onClick={() => setShowTutorial(!showTutorial)}
          style={{
            width: "100%",
            padding: "12px 16px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontFamily: "inherit",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 15 }}>🤔</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#0284c7" }}>
              Gimana cara cari rata-rata?
            </span>
          </span>
          <span style={{
            fontSize: 11,
            color: "#a3a3a3",
            transform: showTutorial ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s",
            display: "inline-block",
          }}>▼</span>
        </button>

        {showTutorial && (
          <div style={{ padding: "0 16px 16px" }}>
            {/* Platform tabs if both selected */}
            {needBoth && (
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {["ig", "tiktok"].map((p) => (
                  <button
                    key={p}
                    onClick={() => setTutorialPlatform(p)}
                    style={{
                      flex: 1,
                      padding: "7px",
                      borderRadius: 8,
                      border: `1px solid ${tutorialPlatform === p ? "#7dd3fc" : "#e5e5e5"}`,
                      background: tutorialPlatform === p ? "rgba(125,211,252,0.1)" : "transparent",
                      color: tutorialPlatform === p ? "#7dd3fc" : "#737373",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {p === "ig" ? "📸 Instagram" : "🎵 TikTok"}
                  </button>
                ))}
              </div>
            )}

            {/* Steps */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {steps.map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{
                    fontSize: 14,
                    minWidth: 22,
                    color: s.icon === "💡" ? "#7dd3fc" : "#737373",
                    marginTop: 1,
                  }}>{s.icon}</span>
                  <span style={{
                    fontSize: 12,
                    color: s.icon === "💡" ? "#262626" : "#525252",
                    lineHeight: 1.6,
                    fontStyle: s.icon === "💡" ? "italic" : "normal",
                  }}>{s.text}</span>
                </div>
              ))}
            </div>

            {/* Quick formula reminder */}
            <div style={{
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: 8,
              background: "#ffffff",
              border: "1px solid #e5e5e5",
              fontSize: 11,
              fontFamily: "monospace",
              color: "#525252",
              lineHeight: 1.7,
            }}>
              <div style={{ color: "#0284c7", fontWeight: 700, marginBottom: 4, fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Formula rata-rata
              </div>
              <div>(video 1 + video 2 + ... + video 10) ÷ 10</div>
              <div style={{ marginTop: 4, color: "#a3a3a3" }}>
                Kalau males hitung manual → paste ke ChatGPT:<br />
                <span style={{ color: "#737373" }}>"Hitung rata-rata dari angka ini: [list angkamu]"</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {(data.platform === "ig" || needBoth) && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 18 }}>📸</span>
            <span style={{ fontWeight: 700, color: "#0284c7" }}>Instagram</span>
          </div>
          <NumInput label="Jumlah Followers" value={data.igFollowers} onChange={(v) => setData({ ...data, igFollowers: v })} />
          <NumInput label="Rata-rata Views / Reach" value={data.igViews} onChange={(v) => setData({ ...data, igViews: v })} hint="Lihat di Instagram Insights → Jangkauan" />
          <NumInput label="Rata-rata Likes" value={data.igLikes} onChange={(v) => setData({ ...data, igLikes: v })} />
          <NumInput label="Rata-rata Komentar" value={data.igComments} onChange={(v) => setData({ ...data, igComments: v })} />
          <NumInput label="Rata-rata Shares" value={data.igShares} onChange={(v) => setData({ ...data, igShares: v })} />
          <NumInput label="Rata-rata Saves" value={data.igSaves} onChange={(v) => setData({ ...data, igSaves: v })} />
          {er > 0 && (
            <div style={{ marginTop: 4, padding: "10px 14px", borderRadius: 8, background: "rgba(125,211,252,0.08)", border: "1px solid rgba(125,211,252,0.2)" }}>
              <span style={{ fontSize: 12, color: "#737373" }}>ER Instagram: </span>
              <span style={{ fontWeight: 800, color: "#0284c7" }}>{er.toFixed(2)}%</span>
              <span style={{ fontSize: 11, color: getERTier(er).color, marginLeft: 8 }}>
                {getERTier(er).label}
              </span>
            </div>
          )}
        </Card>
      )}

      {(data.platform === "tiktok" || needBoth) && (
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 18 }}>🎵</span>
            <span style={{ fontWeight: 700, color: "#0284c7" }}>TikTok</span>
          </div>
          <NumInput label="Jumlah Followers" value={data.tkFollowers} onChange={(v) => setData({ ...data, tkFollowers: v })} />
          <NumInput label="Rata-rata Views" value={data.tkViews} onChange={(v) => setData({ ...data, tkViews: v })} />
          <NumInput label="Rata-rata Likes" value={data.tkLikes} onChange={(v) => setData({ ...data, tkLikes: v })} />
          <NumInput label="Rata-rata Komentar" value={data.tkComments} onChange={(v) => setData({ ...data, tkComments: v })} />
          <NumInput label="Rata-rata Shares" value={data.tkShares} onChange={(v) => setData({ ...data, tkShares: v })} />
          <NumInput label="Rata-rata Favorites (Bookmark)" value={data.tkFavorites || 0} onChange={(v) => setData({ ...data, tkFavorites: v })} hint="Ikon bookmark di sebelah kanan video" />
          {tkEr > 0 && (
            <div style={{ marginTop: 4, padding: "10px 14px", borderRadius: 8, background: "rgba(125,211,252,0.08)", border: "1px solid rgba(125,211,252,0.2)" }}>
              <span style={{ fontSize: 12, color: "#737373" }}>ER TikTok: </span>
              <span style={{ fontWeight: 800, color: "#0284c7" }}>{tkEr.toFixed(2)}%</span>
              <span style={{ fontSize: 11, color: getERTier(tkEr).color, marginLeft: 8 }}>
                {getERTier(tkEr).label}
              </span>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function StepNiche({ data, setData }) {
  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6, color: "#0a0a0a" }}>
        Apa niche kontenmu?
      </h2>
      <p style={{ color: "#737373", fontSize: 14, marginBottom: 24 }}>
        Niche dengan angka lebih tinggi = brand biasanya siap bayar lebih
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {NICHES.map((n) => {
          const pct = Math.round((n.mult - 1) * 100);
          const multLabel = pct > 0 ? `+${pct}% rate` : "Standar";
          const multColor = n.mult >= 1.5 ? "#f59e0b"
            : n.mult >= 1.3 ? "#22c55e"
            : n.mult >= 1.1 ? "#60a5fa"
            : "#a3a3a3";
          return (
            <div
              key={n.id}
              onClick={() => setData({ ...data, niche: n.id })}
              style={{
                padding: "14px 12px",
                borderRadius: 12,
                border: `2px solid ${data.niche === n.id ? "#7dd3fc" : "#e5e5e5"}`,
                background: data.niche === n.id ? "rgba(125,211,252,0.07)" : "#fafafa",
                cursor: "pointer",
                textAlign: "center",
                transition: "all 0.2s",
              }}
            >
              <div style={{ fontSize: 24, marginBottom: 6 }}>{n.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: data.niche === n.id ? "#0284c7" : "#0a0a0a", lineHeight: 1.3 }}>{n.label}</div>
              <div style={{ fontSize: 10, fontWeight: 600, color: multColor, marginTop: 4 }}>{multLabel}</div>
            </div>
          );
        })}
      </div>

      {/* Dynamic hint — appears once a niche is selected */}
      {data.niche && (() => {
        const sel = NICHES.find((n) => n.id === data.niche);
        const pct = Math.round((sel.mult - 1) * 100);
        return (
          <div style={{ marginTop: 14, padding: "11px 14px", borderRadius: 10, background: "rgba(125,211,252,0.06)", border: "1px solid rgba(125,211,252,0.2)", fontSize: 12, color: "#262626", lineHeight: 1.6 }}>
            {sel.icon} <strong>{sel.label}</strong> dipilih ·{" "}
            {pct > 0
              ? <>base rate kamu akan dikali <strong style={{ color: "#0284c7" }}>×{sel.mult}</strong> — {pct}% lebih tinggi dari niche Lifestyle biasa.</>
              : <>ini adalah multiplier standar (×1) — titik tengah semua niche.</>
            }
          </div>
        );
      })()}
    </div>
  );
}

function StepContent({ data, setData }) {
  const toggle = (id) => {
    const cur = data.contentTypes || [];
    setData({
      ...data,
      contentTypes: cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id],
    });
  };
  const selected = data.contentTypes || [];
  const relevant = CONTENT_TYPES.filter((c) => {
    if (data.platform === "ig") return ["reel", "feed", "story", "ugc"].includes(c.id);
    if (data.platform === "tiktok") return ["tiktok", "ugc"].includes(c.id);
    return true;
  });

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6, color: "#0a0a0a" }}>
        Jenis konten apa yang kamu tawarkan?
      </h2>
      <p style={{ color: "#737373", fontSize: 14, marginBottom: 24 }}>
        Pilih semua yang relevan — rate card hanya menampilkan yang kamu pilih
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {relevant.map((c) => {
          const on = selected.includes(c.id);
          return (
            <div
              key={c.id}
              onClick={() => toggle(c.id)}
              style={{
                padding: "14px 18px",
                borderRadius: 12,
                border: `2px solid ${on ? "#7dd3fc" : "#e5e5e5"}`,
                background: on ? "rgba(125,211,252,0.07)" : "#fafafa",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transition: "all 0.2s",
              }}
            >
              <span style={{ fontWeight: 600, color: on ? "#0284c7" : "#0a0a0a", fontSize: 14 }}>{c.label}</span>
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  border: `2px solid ${on ? "#7dd3fc" : "#d4d4d4"}`,
                  background: on ? "#7dd3fc" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  color: "#0a0a0a",
                  fontWeight: 900,
                }}
              >
                {on ? "✓" : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepAddons({ data, setData }) {
  const toggle = (id) => {
    const cur = data.addons || [];
    setData({
      ...data,
      addons: cur.includes(id) ? cur.filter((a) => a !== id) : [...cur, id],
    });
  };
  const selected = data.addons || [];

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6, color: "#0a0a0a" }}>
        Add-on & Syarat Deal
      </h2>
      <p style={{ color: "#737373", fontSize: 14, marginBottom: 24 }}>
        Centang semua yang berlaku — otomatis menambah rate
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {ADDONS.map((a) => {
          const on = selected.includes(a.id);
          return (
            <div
              key={a.id}
              onClick={() => toggle(a.id)}
              style={{
                padding: "13px 16px",
                borderRadius: 12,
                border: `1px solid ${on ? "#7dd3fc" : "#f0f0f0"}`,
                background: on ? "rgba(125,211,252,0.07)" : "#fafafa",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transition: "all 0.2s",
              }}
            >
              <div>
                <div style={{ fontWeight: 600, color: on ? "#0284c7" : "#0a0a0a", fontSize: 13 }}>{a.label}</div>
                <div style={{ fontSize: 11, color: "#22c55e", marginTop: 2 }}>+{(a.pct * 100).toFixed(0)}%</div>
              </div>
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  border: `2px solid ${on ? "#7dd3fc" : "#d4d4d4"}`,
                  background: on ? "#7dd3fc" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  color: "#0a0a0a",
                  fontWeight: 900,
                  flexShrink: 0,
                }}
              >
                {on ? "✓" : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BenchmarkBar({ label, min, max, yourRate }) {
  // Show your rate on a horizontal scale from min to max
  // If yourRate is outside the range, clamp visually but show the actual number
  const range = max - min;
  const pct = yourRate < min ? 0 : yourRate > max ? 100 : ((yourRate - min) / range) * 100;
  const inRange = yourRate >= min && yourRate <= max;
  const above = yourRate > max;
  const below = yourRate < min && yourRate > 0;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#171717" }}>{label}</span>
        <span style={{ fontSize: 11, color: "#737373" }}>
          {fmt(min)} – {fmt(max)}
        </span>
      </div>
      <div style={{ position: "relative", height: 28, background: "#f5f5f5", borderRadius: 6, overflow: "hidden" }}>
        {/* Industry range bar */}
        <div style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "100%",
          background: "linear-gradient(90deg, rgba(96,165,250,0.2), rgba(96,165,250,0.4))",
        }} />
        {/* Your rate marker */}
        {yourRate > 0 && (
          <div style={{
            position: "absolute",
            left: `${pct}%`,
            top: -2,
            bottom: -2,
            width: 3,
            background: "#7dd3fc",
            boxShadow: "0 0 8px rgba(125,211,252,0.8)",
            transform: "translateX(-50%)",
          }} />
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 10, color: "#a3a3a3" }}>
          Rate kamu: <span style={{ color: "#0284c7", fontWeight: 700 }}>{fmt(yourRate)}</span>
        </span>
        <span style={{ fontSize: 10, color: above ? "#22c55e" : below ? "#fb923c" : inRange ? "#60a5fa" : "#a3a3a3", fontWeight: 600 }}>
          {above ? "🚀 Di atas pasar" : below ? "⚠️ Undervalued" : inRange ? "✓ Standar pasar" : "—"}
        </span>
      </div>
    </div>
  );
}

function StepResult({ data, setData, setStep }) {
  const niche = NICHES.find((n) => n.id === data.niche) || NICHES[6];
  const selectedContent = (data.contentTypes || []);
  const selectedAddons = (data.addons || []).filter((id) => OTHER_ADDONS.find((a) => a.id === id));
  const exclusivityOpt = EXCLUSIVITY_OPTIONS.find((e) => e.id === (data.exclusivity || "none")) || EXCLUSIVITY_OPTIONS[0];
  const addonMult = 1 + exclusivityOpt.pct + selectedAddons.reduce((acc, id) => {
    const a = OTHER_ADDONS.find((x) => x.id === id);
    return acc + (a ? a.pct : 0);
  }, 0);

  const igFollowers = data.igFollowers || 0;
  const tkFollowers = data.tkFollowers || 0;
  const igViews = data.igViews || 0;
  const tkViews = data.tkViews || 0;

  const igBase = calcBaseRate("ig", igFollowers, igViews, niche.mult);
  const tkBase = calcBaseRate("tiktok", tkFollowers, tkViews, niche.mult);

  const primaryBase = data.platform === "ig" ? igBase
    : data.platform === "tiktok" ? tkBase
    : (igBase + tkBase) / 2;

  const igER = igFollowers > 0
    ? (((data.igLikes + data.igComments + data.igShares + data.igSaves) / 10) / igFollowers) * 100
    : 0;
  const tkER = tkFollowers > 0
    ? (((data.tkLikes + data.tkComments + data.tkShares + (data.tkFavorites || 0)) / 10) / tkFollowers) * 100
    : 0;

  const mainFollowers = data.platform === "ig" ? igFollowers
    : data.platform === "tiktok" ? tkFollowers
    : Math.max(igFollowers, tkFollowers);
  const mainER = data.platform === "ig" ? igER
    : data.platform === "tiktok" ? tkER
    : Math.max(igER, tkER);

  const followerTier = getFollowerTier(mainFollowers);
  const erTier = getERTier(mainER);

  const baseRates = selectedContent.map((id) => {
    const ct = CONTENT_TYPES.find((c) => c.id === id);
    const base = primaryBase * ct.base;
    return { ...ct, min: Math.round(base * 0.8), max: Math.round(base * 1.3) };
  });

  const rates = selectedContent.map((id) => {
    const ct = CONTENT_TYPES.find((c) => c.id === id);
    const base = primaryBase * ct.base * addonMult;
    return { ...ct, min: Math.round(base * 0.8), max: Math.round(base * 1.3) };
  });

  const filteredOtherAddons = OTHER_ADDONS.filter((a) => {
    if (a.id === "crossig") return data.platform === "tiktok";
    if (a.id === "crosstk") return data.platform === "ig";
    return true;
  });

  const [copied, setCopied] = useState(false);

  // Calculate the underlying numbers for transparency
  const platformLabel = data.platform === "ig" ? "Instagram" : data.platform === "tiktok" ? "TikTok" : "Multi-platform";
  const cpmUsed = data.platform === "ig" ? BASE_CPM.ig : data.platform === "tiktok" ? BASE_CPM.tiktok : (BASE_CPM.ig + BASE_CPM.tiktok) / 2;
  const mainViews = data.platform === "ig" ? igViews : data.platform === "tiktok" ? tkViews : Math.max(igViews, tkViews);
  const viewBasedCalc = (mainViews / 1000) * cpmUsed;
  const followerBasedCalc = mainFollowers * 12;
  const weightedBase = viewBasedCalc * 0.7 + followerBasedCalc * 0.3;
  const afterNiche = weightedBase * niche.mult;

  // ROI justification calcs
  const avgEngagements = mainFollowers > 0 ? (mainER / 100) * mainFollowers : 0;
  const topRateMax = rates.length > 0 ? Math.max(...rates.map(r => r.max)) : 0;
  const costPerView = mainViews > 0 ? topRateMax / mainViews : 0;
  const costPerEngagement = avgEngagements > 0 ? topRateMax / avgEngagements : 0;
  // Meta/TikTok ads in Indonesia: avg CPM ~Rp 25-50K, CPC ~Rp 2-8K
  const adsCPMComparison = 35000;
  const adsCostForSameReach = (mainViews / 1000) * adsCPMComparison;

  // Benchmark — typical Indonesian creator rates per tier
  const benchmarks = {
    Nano:    { reel: [150000, 500000],     tiktok: [100000, 400000] },
    Micro:   { reel: [500000, 2500000],    tiktok: [400000, 2000000] },
    "Mid-tier": { reel: [2500000, 10000000], tiktok: [2000000, 8000000] },
    Macro:   { reel: [10000000, 35000000], tiktok: [8000000, 25000000] },
    Mega:    { reel: [35000000, 100000000],tiktok: [25000000, 80000000] },
  };
  const tierBenchmark = benchmarks[followerTier.label] || benchmarks.Nano;

  const copyText = () => {
    const lines = [
      "═══════════════════════════════════",
      "        RATE CARD KREATOR",
      "═══════════════════════════════════",
      "",
      `Platform     : ${platformLabel}`,
      `Niche        : ${niche.label}`,
      `Tier         : ${followerTier.label} Creator`,
      `Followers    : ${mainFollowers.toLocaleString("id-ID")}`,
      `Avg Views    : ${mainViews.toLocaleString("id-ID")}`,
      `ER           : ${mainER.toFixed(2)}% (${erTier.label})`,
      "",
      "───────────────────────────────────",
      "  💰 HARGA PER KONTEN",
      "───────────────────────────────────",
      ...rates.map((r) => `• ${r.label}\n   ${fmtRange(r.min, r.max)}`),
      "",
      addonMult > 1 ? "───────────────────────────────────" : "",
      addonMult > 1 ? "  ➕ ADD-ONS AKTIF" : "",
      addonMult > 1 ? "───────────────────────────────────" : "",
      exclusivityOpt.pct > 0 ? `• ${exclusivityOpt.label} (+${(exclusivityOpt.pct * 100).toFixed(0)}%)` : "",
      ...selectedAddons.map((id) => {
        const a = OTHER_ADDONS.find((x) => x.id === id);
        return a ? `• ${a.label} (+${(a.pct * 100).toFixed(0)}%)` : "";
      }),
      addonMult > 1 ? `Total Multiplier: ×${addonMult.toFixed(2)}` : "",
      "",
      "───────────────────────────────────",
      "  💎 KENAPA WORTH IT BUAT BRAND",
      "───────────────────────────────────",
      `• Cost per View: Rp ${costPerView.toFixed(0)}`,
      avgEngagements > 0 ? `• Cost per Engagement: Rp ${Math.round(costPerEngagement).toLocaleString("id-ID")}` : "",
      `• Reach setara butuh ${fmt(adsCostForSameReach)} jika pakai Meta/TikTok Ads`,
      `• Plus: trust-driven konversi 2-5× lebih tinggi dari paid ads`,
      `• Plus: evergreen content yang terus jalan setelah posting`,
      "",
      "───────────────────────────────────",
      "  📊 BENCHMARK INDUSTRI",
      "───────────────────────────────────",
      `Standar creator tier ${followerTier.label} di Indonesia:`,
      `• Instagram Reel: ${fmtRange(tierBenchmark.reel[0], tierBenchmark.reel[1])}`,
      `• TikTok Video:   ${fmtRange(tierBenchmark.tiktok[0], tierBenchmark.tiktok[1])}`,
      "",
      "───────────────────────────────────",
      "  🧮 BREAKDOWN PERHITUNGAN",
      "───────────────────────────────────",
      `Step 1 · CPM-based: (${mainViews.toLocaleString("id-ID")} ÷ 1.000) × ${fmt(cpmUsed)} = ${fmt(viewBasedCalc)}`,
      `Step 2 · Follower-based: ${mainFollowers.toLocaleString("id-ID")} × Rp 12 = ${fmt(followerBasedCalc)}`,
      `Step 3 · Weighted blend (70/30): ${fmt(weightedBase)}`,
      `Step 4 · Niche multiplier ×${niche.mult}: ${fmt(afterNiche)}`,
      selectedAddons.length > 0 ? `Step 5 · Add-on stack ×${addonMult.toFixed(2)}` : "",
      `Step ${selectedAddons.length > 0 ? "6" : "5"} · Range: min (×0.8 floor) – max (×1.3 asking)`,
      "",
      "───────────────────────────────────",
      "* Rate ini estimasi berbasis CPM, ER, & benchmark industri.",
      "* Sesuaikan dengan pengalaman, portofolio, dan negosiasi.",
      "═══════════════════════════════════",
    ].filter(Boolean).join("\n");
    navigator.clipboard.writeText(lines);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4, color: "#0a0a0a" }}>
        Rate Card Kamu 🎉
      </h2>
      <p style={{ color: "#737373", fontSize: 13, marginBottom: 16 }}>
        Berdasarkan statistik & faktor deal yang kamu masukkan
      </p>

      {/* Download PDF CTA */}
      <button
        onClick={() => setStep(5)}
        style={{
          width: "100%",
          padding: "14px 18px",
          marginBottom: 20,
          borderRadius: 12,
          background: "#0284c7",
          border: "none",
          color: "#ffffff",
          fontWeight: 800,
          fontSize: 14,
          cursor: "pointer",
          fontFamily: "inherit",
          letterSpacing: "0.02em",
          boxShadow: "0 4px 12px rgba(2,132,199,0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 16 }}>📄</span>
        <span>Download PDF — Siap Kirim ke Klien</span>
      </button>

      {/* Tier badges */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ padding: "6px 14px", borderRadius: 99, background: followerTier.color + "22", border: `1px solid ${followerTier.color}44`, fontSize: 12, fontWeight: 700, color: followerTier.color }}>
          {followerTier.label} Creator
        </div>
        <div style={{ padding: "6px 14px", borderRadius: 99, background: erTier.color + "22", border: `1px solid ${erTier.color}44`, fontSize: 12, fontWeight: 700, color: erTier.color }}>
          ER {mainER.toFixed(2)}% · {erTier.label}
        </div>
        <div style={{ padding: "6px 14px", borderRadius: 99, background: "rgba(125,211,252,0.1)", border: "1px solid rgba(125,211,252,0.3)", fontSize: 12, fontWeight: 700, color: "#0284c7" }}>
          {niche.icon} {niche.label}
        </div>
      </div>

      {/* Rate table — base rates without add-ons */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#a3a3a3", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>
          Harga Dasar per Konten
        </div>
        {baseRates.length === 0 && (
          <p style={{ color: "#a3a3a3", fontSize: 13 }}>Tidak ada jenis konten yang dipilih.</p>
        )}
        {baseRates.map((r, i) => (
          <div
            key={r.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 0",
              borderBottom: i < baseRates.length - 1 ? "1px solid #f0f0f0" : "none",
            }}
          >
            <span style={{ fontSize: 13, color: "#171717", fontWeight: 500 }}>{r.label}</span>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#0284c7" }}>{fmt(r.max)}</div>
              <div style={{ fontSize: 11, color: "#a3a3a3" }}>min {fmt(r.min)}</div>
            </div>
          </div>
        ))}
      </Card>

      {/* Inline Add-ons */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#a3a3a3", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>
          Add-ons (Opsional)
        </div>

        {/* Exclusivity — radio group enforces mutual exclusivity */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#525252", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 8 }}>Eksklusivitas</div>
          {EXCLUSIVITY_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #f5f5f5", cursor: "pointer" }}
            >
              <input
                type="radio"
                name="exclusivity"
                value={opt.id}
                checked={(data.exclusivity || "none") === opt.id}
                onChange={() => setData({ ...data, exclusivity: opt.id })}
                style={{ accentColor: "#0284c7", width: 16, height: 16, cursor: "pointer", flexShrink: 0 }}
              />
              <span style={{ flex: 1, fontSize: 13, color: "#171717" }}>{opt.label}</span>
              {opt.pct > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, color: "#22c55e" }}>+{(opt.pct * 100).toFixed(0)}%</span>
              )}
            </label>
          ))}
        </div>

        {/* Other add-ons — independent checkboxes */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#525252", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 8 }}>Lainnya</div>
          {filteredOtherAddons.map((a) => {
            const on = selectedAddons.includes(a.id);
            return (
              <label
                key={a.id}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #f5f5f5", cursor: "pointer" }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => {
                    const cur = data.addons || [];
                    setData({ ...data, addons: on ? cur.filter((x) => x !== a.id) : [...cur, a.id] });
                  }}
                  style={{ accentColor: "#0284c7", width: 16, height: 16, cursor: "pointer", flexShrink: 0 }}
                />
                <span style={{ flex: 1, fontSize: 13, color: "#171717" }}>{a.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#22c55e" }}>+{(a.pct * 100).toFixed(0)}%</span>
              </label>
            );
          })}
        </div>

        {/* Live total — appears only when add-ons are active */}
        {addonMult > 1 && (
          <div style={{ marginTop: 16, padding: "14px", borderRadius: 10, background: "rgba(125,211,252,0.07)", border: "1px solid rgba(125,211,252,0.2)" }}>
            <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 10 }}>
              Total · ×{addonMult.toFixed(2)}
            </div>
            {rates.map((r, i) => (
              <div
                key={r.id}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: i < rates.length - 1 ? "1px solid rgba(125,211,252,0.12)" : "none" }}
              >
                <span style={{ fontSize: 13, color: "#262626" }}>{r.label}</span>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0284c7" }}>{fmt(r.max)}</div>
                  <div style={{ fontSize: 10, color: "#a3a3a3" }}>min {fmt(r.min)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ROI Justification */}
      {topRateMax > 0 && mainViews > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 16 }}>💎</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#0a0a0a" }}>Kenapa rate ini worth it untuk brand</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Cost per view */}
            <div style={{ background: "#f5f5f5", borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ fontSize: 11, color: "#737373", marginBottom: 4 }}>Cost per View (CPV)</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7" }}>Rp {costPerView.toFixed(0)}</div>
              <div style={{ fontSize: 10, color: "#a3a3a3", marginTop: 4, lineHeight: 1.5 }}>
                Brand bayar rata-rata Rp {costPerView.toFixed(0)} per view yang kontenmu hasilkan
              </div>
            </div>

            {/* Cost per engagement */}
            {avgEngagements > 0 && (
              <div style={{ background: "#f5f5f5", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 11, color: "#737373", marginBottom: 4 }}>Cost per Engagement (CPE)</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7" }}>Rp {Math.round(costPerEngagement).toLocaleString("id-ID")}</div>
                <div style={{ fontSize: 10, color: "#a3a3a3", marginTop: 4, lineHeight: 1.5 }}>
                  Per like/komen/share — engagement organik jauh lebih bernilai dari paid traffic
                </div>
              </div>
            )}

            {/* Ads comparison */}
            <div style={{ background: "linear-gradient(135deg, rgba(125,211,252,0.08), rgba(34,197,94,0.05))", borderRadius: 10, padding: "12px 14px", border: "1px solid rgba(125,211,252,0.15)" }}>
              <div style={{ fontSize: 11, color: "#262626", marginBottom: 6, fontWeight: 600 }}>
                💡 Perbandingan vs Meta/TikTok Ads
              </div>
              <div style={{ fontSize: 12, color: "#262626", lineHeight: 1.7 }}>
                Untuk reach yang sama ({mainViews.toLocaleString("id-ID")} views), brand butuh budget paid ads sekitar <span style={{ color: "#0284c7", fontWeight: 700 }}>{fmt(adsCostForSameReach)}</span> — tanpa kepercayaan & autoritas creator.
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#737373", lineHeight: 1.6, paddingTop: 4 }}>
              <strong style={{ color: "#262626" }}>Bonus value:</strong> trust-driven konversi 2-5× lebih tinggi, evergreen content yang terus jalan setelah posting, dan akses ke audiens niche yang sulit dicapai lewat iklan biasa.
            </div>
          </div>
        </Card>
      )}

      {/* Benchmark vs other Indo creators */}
      {topRateMax > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 16 }}>📊</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#0a0a0a" }}>Benchmark Creator Indonesia</span>
          </div>

          <p style={{ fontSize: 11, color: "#737373", marginBottom: 14, lineHeight: 1.5 }}>
            Range standar industri untuk creator tier <span style={{ color: followerTier.color, fontWeight: 700 }}>{followerTier.label}</span> di Indonesia:
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <BenchmarkBar
              label="Instagram Reel"
              min={tierBenchmark.reel[0]}
              max={tierBenchmark.reel[1]}
              yourRate={rates.find(r => r.id === "reel")?.max || 0}
            />
            <BenchmarkBar
              label="TikTok Video"
              min={tierBenchmark.tiktok[0]}
              max={tierBenchmark.tiktok[1]}
              yourRate={rates.find(r => r.id === "tiktok")?.max || 0}
            />
          </div>

          <p style={{ fontSize: 10, color: "#a3a3a3", marginTop: 12, lineHeight: 1.5, fontStyle: "italic" }}>
            Sumber: data agregat agency Indonesia 2024-2025. Creator dengan ER tinggi & niche premium berhak di range atas.
          </p>
        </Card>
      )}

      {/* Calculation reasoning */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <span style={{ fontSize: 16 }}>🧮</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#0a0a0a" }}>Bagaimana cara hitungnya?</span>
        </div>

        <div>
          {/* Step 1: Inputs */}
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 1 · Data Kamu
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#262626", lineHeight: 1.8 }}>
                <div>Platform: <span style={{ color: "#0a0a0a", fontWeight: 600 }}>{platformLabel}</span></div>
                <div>Followers: <span style={{ color: "#0a0a0a", fontWeight: 600 }}>{mainFollowers.toLocaleString("id-ID")}</span></div>
                <div>Avg Views: <span style={{ color: "#0a0a0a", fontWeight: 600 }}>{mainViews.toLocaleString("id-ID")}</span></div>
                <div>Engagement Rate: <span style={{ color: "#0a0a0a", fontWeight: 600 }}>{mainER.toFixed(2)}%</span></div>
              </div>
            </div>

            {/* Step 2: View-based */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 2 · Hitung berdasar CPM
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#262626", lineHeight: 1.6, fontFamily: "monospace" }}>
                <div>(Views ÷ 1.000) × CPM Indonesia</div>
                <div style={{ color: "#a3a3a3" }}>= ({mainViews.toLocaleString("id-ID")} ÷ 1.000) × {fmt(cpmUsed)}</div>
                <div style={{ color: "#0284c7", fontWeight: 700, marginTop: 4 }}>= {fmt(viewBasedCalc)}</div>
              </div>
            </div>

            {/* Step 3: Follower-based */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 3 · Hitung berdasar follower
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#262626", lineHeight: 1.6, fontFamily: "monospace" }}>
                <div>Followers × Rp 12 per follower</div>
                <div style={{ color: "#a3a3a3" }}>= {mainFollowers.toLocaleString("id-ID")} × Rp 12</div>
                <div style={{ color: "#0284c7", fontWeight: 700, marginTop: 4 }}>= {fmt(followerBasedCalc)}</div>
              </div>
            </div>

            {/* Step 4: Weighted blend */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 4 · Gabungkan (70% views, 30% followers)
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#262626", lineHeight: 1.6, fontFamily: "monospace" }}>
                <div style={{ color: "#a3a3a3" }}>= ({fmt(viewBasedCalc)} × 0.7) + ({fmt(followerBasedCalc)} × 0.3)</div>
                <div style={{ color: "#0284c7", fontWeight: 700, marginTop: 4 }}>= {fmt(weightedBase)}</div>
              </div>
              <p style={{ fontSize: 10, color: "#a3a3a3", marginTop: 6, lineHeight: 1.5 }}>
                Views diberi bobot lebih besar karena lebih relevan untuk brand modern — mereka bayar reach, bukan vanity metric follower count.
              </p>
            </div>

            {/* Step 5: Niche multiplier */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 5 · Kalikan dengan niche multiplier
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#262626", lineHeight: 1.6, fontFamily: "monospace" }}>
                <div style={{ color: "#a3a3a3" }}>{fmt(weightedBase)} × {niche.mult} ({niche.label})</div>
                <div style={{ color: "#0284c7", fontWeight: 700, marginTop: 4 }}>= {fmt(afterNiche)} <span style={{ fontSize: 10, color: "#a3a3a3", fontWeight: 400 }}>(base rate)</span></div>
              </div>
            </div>

            {/* Step 6: Per content type */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 6 · Kalikan per jenis konten
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 11, color: "#262626", lineHeight: 1.8, fontFamily: "monospace" }}>
                {rates.map((r) => (
                  <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span>{r.label} (×{r.base})</span>
                    <span style={{ color: "#0a0a0a" }}>{fmt(afterNiche * r.base)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 7: Add-ons */}
            {selectedAddons.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                  Step 7 · Tambah Add-on (×{addonMult.toFixed(2)})
                </div>
                <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 11, color: "#262626", lineHeight: 1.8, fontFamily: "monospace" }}>
                  <div style={{ color: "#a3a3a3" }}>1.0 base{selectedAddons.map((id) => {
                    const a = ADDONS.find((x) => x.id === id);
                    return ` + ${a.pct}`;
                  }).join("")} = ×{addonMult.toFixed(2)}</div>
                </div>
              </div>
            )}

            {/* Step 8: Range */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                Step 8 · Tentukan range (negotiation buffer)
              </div>
              <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 12px", fontSize: 11, color: "#262626", lineHeight: 1.6, fontFamily: "monospace" }}>
                <div>Min: rate × 0.8 <span style={{ color: "#a3a3a3" }}>(floor untuk negosiasi)</span></div>
                <div>Max: rate × 1.3 <span style={{ color: "#a3a3a3" }}>(asking price)</span></div>
              </div>
              <p style={{ fontSize: 10, color: "#a3a3a3", marginTop: 6, lineHeight: 1.5 }}>
                Selalu mulai negosiasi di angka max. Min adalah batas terendah yang seharusnya kamu terima.
              </p>
            </div>
        </div>
      </Card>

      {/* Disclaimer */}
      <p style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 16, lineHeight: 1.6 }}>
        * Rate ini adalah estimasi berbasis CPM & data engagement. Sesuaikan dengan pengalaman, portofolio, dan negosiasi aktual kamu.
      </p>

      {/* Copy button */}
      <button
        onClick={copyText}
        style={{
          width: "100%",
          padding: "14px",
          borderRadius: 12,
          background: copied ? "rgba(34,197,94,0.15)" : "rgba(125,211,252,0.1)",
          border: `1px solid ${copied ? "rgba(34,197,94,0.4)" : "rgba(125,211,252,0.3)"}`,
          color: copied ? "#22c55e" : "#7dd3fc",
          fontWeight: 700,
          fontSize: 14,
          cursor: "pointer",
          transition: "all 0.2s",
          fontFamily: "inherit",
          letterSpacing: "0.02em",
        }}
      >
        {copied ? "✓ Tersalin ke Clipboard!" : "📋 Copy Rate Card"}
      </button>
    </div>
  );
}

// ── STEP PDF ─────────────────────────────────────────────────────────────────

function StepPDF({ data, setData, setStep }) {
  const [showError, setShowError] = useState(false);

  const emailValid = data.creatorEmail && /\S+@\S+\.\S+/.test(data.creatorEmail);
  const allFilled = data.creatorName?.trim() && data.creatorHandle?.trim() && emailValid;

  const handlePrint = async () => {
    if (!allFilled) {
      setShowError(true);
      return;
    }
    setShowError(false);
    await supabase.from("submissions").insert({
      name: data.creatorName,
      handle: data.creatorHandle,
      email: data.creatorEmail,
      platform: data.platform,
      niche: data.niche,
    });
    window.print();
  };

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4, color: "#0a0a0a" }}>
        Siapkan PDF kamu 📄
      </h2>
      <p style={{ color: "#737373", fontSize: 13, marginBottom: 20 }}>
        Isi info kamu — akan muncul di header PDF rate card
      </p>

      {/* Creator info form */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#a3a3a3", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>
          Info Kreator
        </div>
        <TextInput
          label="Nama / Brand *"
          value={data.creatorName}
          onChange={(v) => { setData({ ...data, creatorName: v }); setShowError(false); }}
          placeholder="Contoh: Christine"
        />
        <TextInput
          label="Social Media Handle *"
          value={data.creatorHandle}
          onChange={(v) => { setData({ ...data, creatorHandle: v }); setShowError(false); }}
          placeholder="@username"
          hint="Akun utama yang dipakai buat brand deal"
        />
        <TextInput
          label="Email (untuk brand outreach) *"
          value={data.creatorEmail}
          onChange={(v) => { setData({ ...data, creatorEmail: v }); setShowError(false); }}
          placeholder="kamu@email.com"
          type="email"
        />
        {data.creatorEmail && !emailValid && (
          <p style={{ fontSize: 11, color: "#ef4444", marginTop: -8, marginBottom: 8 }}>
            Format email belum tepat
          </p>
        )}
      </Card>

      {/* Donation section - hidden for testing */}
      {false && <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#0a0a0a" }}>Traktirin Christine</span>
          <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 99, background: "#f5f5f5", color: "#737373", fontWeight: 600 }}>OPSIONAL</span>
        </div>

        {/* Photo + text row */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
          <img
            src="/christine.png"
            alt="Christine"
            style={{ width: "30%", aspectRatio: "1/1", borderRadius: 16, objectFit: "cover", flexShrink: 0, border: "2px solid #e5e5e5" }}
          />
          <p style={{ fontSize: 12, color: "#737373", lineHeight: 1.6, margin: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 800, color: "#0a0a0a" }}>Hey aku Christine!</span><br/>
            Yang bikin tool ini. Thank you banget udah pake!! Tool ini GRATIS selamanya. Tapi kalo mau support boleh traktir aku Milk Tea satu hehe 🙏
          </p>
        </div>

        {/* Contact buttons */}
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <a
            href="mailto:chenchristine.kx@gmail.com"
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #e5e5e5",
              background: "#fafafa",
              color: "#525252",
              fontWeight: 700,
              fontSize: 12,
              textAlign: "center",
              textDecoration: "none",
              boxSizing: "border-box",
            }}
          >
            ✉️ Email Me
          </a>
          <a
            href="https://yourlinks.page"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #e5e5e5",
              background: "#fafafa",
              color: "#525252",
              fontWeight: 700,
              fontSize: 12,
              textAlign: "center",
              textDecoration: "none",
              boxSizing: "border-box",
            }}
          >
            🔗 My Links
          </a>
        </div>

        {/* Trakteer button */}
        <a
          href="https://trakteer.id/christine.kxc/tip?open=true"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "block",
            width: "100%",
            padding: "14px 18px",
            marginBottom: 10,
            borderRadius: 12,
            background: "linear-gradient(135deg, #f97316, #ec4899)",
            color: "#ffffff",
            fontWeight: 800,
            fontSize: 15,
            textAlign: "center",
            textDecoration: "none",
            letterSpacing: "0.02em",
            boxShadow: "0 4px 16px rgba(249,115,22,0.4)",
            boxSizing: "border-box",
          }}
        >
          🧋 Traktirin Milk Tea
        </a>

        {/* PayPal button */}
        <a
          href="https://paypal.me/christnech"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "block",
            width: "100%",
            padding: "14px 18px",
            borderRadius: 12,
            background: "linear-gradient(135deg, #0070ba, #003087)",
            color: "#ffffff",
            fontWeight: 800,
            fontSize: 15,
            textAlign: "center",
            textDecoration: "none",
            letterSpacing: "0.02em",
            boxShadow: "0 4px 16px rgba(0,112,186,0.35)",
            boxSizing: "border-box",
          }}
        >
          💙 Donate via PayPal
        </a>
      </Card>}

      {/* Generate PDF button */}
      <button
        onClick={handlePrint}
        style={{
          width: "100%",
          padding: "16px 18px",
          marginBottom: 8,
          borderRadius: 12,
          background: allFilled ? "#0284c7" : "#f5f5f5",
          border: "none",
          color: allFilled ? "#ffffff" : "#a3a3a3",
          fontWeight: 800,
          fontSize: 14,
          cursor: allFilled ? "pointer" : "not-allowed",
          fontFamily: "inherit",
          letterSpacing: "0.02em",
          boxShadow: allFilled ? "0 4px 12px rgba(2,132,199,0.25)" : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 16 }}>⬇️</span>
        <span>Generate & Download PDF (FREE) </span>
      </button>

      {showError && (
        <p style={{ fontSize: 12, color: "#ef4444", textAlign: "center", marginBottom: 8, fontWeight: 600 }}>
          Lengkapi semua field yang wajib diisi dulu ya (nama, handle, dan email) ✦
        </p>
      )}

      <p style={{ fontSize: 11, color: "#a3a3a3", textAlign: "center", lineHeight: 1.6, marginBottom: 16 }}>
        Akan terbuka dialog print browser → pilih <strong>"Save as PDF"</strong> sebagai destination
      </p>

      <button
        onClick={() => setStep(4)}
        style={{
          width: "100%",
          padding: "12px",
          borderRadius: 12,
          background: "transparent",
          border: "1px solid #e5e5e5",
          color: "#737373",
          fontWeight: 600,
          fontSize: 13,
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        ← Kembali ke Rate Card
      </button>
    </div>
  );
}

// ── PRINT LAYOUT (for PDF generation) ────────────────────────────────────────

function PrintLayout({ data }) {
  // Recalculate everything from data
  const niche = NICHES.find((n) => n.id === data.niche) || NICHES[6];
  const selectedContent = data.contentTypes || [];
  const selectedAddons = (data.addons || []).filter((id) => OTHER_ADDONS.find((a) => a.id === id));
  const exclusivityOpt = EXCLUSIVITY_OPTIONS.find((e) => e.id === (data.exclusivity || "none")) || EXCLUSIVITY_OPTIONS[0];
  const addonMult = 1 + exclusivityOpt.pct + selectedAddons.reduce((acc, id) => {
    const a = OTHER_ADDONS.find((x) => x.id === id);
    return acc + (a ? a.pct : 0);
  }, 0);

  const igFollowers = data.igFollowers || 0;
  const tkFollowers = data.tkFollowers || 0;
  const igViews = data.igViews || 0;
  const tkViews = data.tkViews || 0;
  const igBase = calcBaseRate("ig", igFollowers, igViews, niche.mult);
  const tkBase = calcBaseRate("tiktok", tkFollowers, tkViews, niche.mult);
  const primaryBase = data.platform === "ig" ? igBase
    : data.platform === "tiktok" ? tkBase
    : (igBase + tkBase) / 2;

  const igER = igFollowers > 0
    ? (((data.igLikes + data.igComments + data.igShares + data.igSaves) / 10) / igFollowers) * 100
    : 0;
  const tkER = tkFollowers > 0
    ? (((data.tkLikes + data.tkComments + data.tkShares + (data.tkFavorites || 0)) / 10) / tkFollowers) * 100
    : 0;

  const mainFollowers = data.platform === "ig" ? igFollowers
    : data.platform === "tiktok" ? tkFollowers
    : Math.max(igFollowers, tkFollowers);
  const mainER = data.platform === "ig" ? igER
    : data.platform === "tiktok" ? tkER
    : Math.max(igER, tkER);
  const mainViews = data.platform === "ig" ? igViews
    : data.platform === "tiktok" ? tkViews
    : Math.max(igViews, tkViews);

  const followerTier = getFollowerTier(mainFollowers);
  const erTier = getERTier(mainER);

  const rates = selectedContent.map((id) => {
    const ct = CONTENT_TYPES.find((c) => c.id === id);
    const base = primaryBase * ct.base * addonMult;
    return { ...ct, min: Math.round(base * 0.8), max: Math.round(base * 1.3) };
  });

  const topRateMax = rates.length > 0 ? Math.max(...rates.map(r => r.max)) : 0;
  const costPerView = mainViews > 0 ? topRateMax / mainViews : 0;
  const adsCPMComparison = 35000;
  const adsCostForSameReach = (mainViews / 1000) * adsCPMComparison;

  const platformLabel = data.platform === "ig" ? "Instagram" : data.platform === "tiktok" ? "TikTok" : "Instagram + TikTok";

  const today = new Date().toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" });

  // Pure inline styles only — print stylesheets are unreliable
  return (
    <div className="print-only" style={{
      fontFamily: "'DM Sans', system-ui, sans-serif",
      color: "#0a0a0a",
      background: "#ffffff",
      padding: "40px 50px",
      maxWidth: "800px",
      margin: "0 auto",
      fontSize: "11pt",
      lineHeight: 1.5,
    }}>
      {/* Header */}
      <div style={{ borderBottom: "3px solid #0284c7", paddingBottom: 20, marginBottom: 28 }}>
        <div style={{ fontSize: "9pt", color: "#737373", letterSpacing: "0.15em", textTransform: "uppercase", fontWeight: 700, marginBottom: 8 }}>
          Creator Rate Card
        </div>
        <div style={{ fontSize: "28pt", fontWeight: 900, color: "#0a0a0a", lineHeight: 1.1, marginBottom: 6 }}>
          {data.creatorName || "Creator Name"}
        </div>
        <div style={{ fontSize: "12pt", color: "#0284c7", fontWeight: 600 }}>
          {data.creatorHandle || "@handle"}
        </div>
        {data.creatorEmail && (
          <div style={{ fontSize: "10pt", color: "#525252", marginTop: 4 }}>
            {data.creatorEmail}
          </div>
        )}
        <div style={{ fontSize: "9pt", color: "#a3a3a3", marginTop: 14 }}>
          Issued: {today}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: "flex", gap: 12, marginBottom: 28 }}>
        <StatBox label="Platform" value={platformLabel} />
        <StatBox label="Tier" value={followerTier.label} />
        <StatBox label="Followers" value={mainFollowers.toLocaleString("id-ID")} />
        <StatBox label="Engagement" value={`${mainER.toFixed(2)}%`} />
        <StatBox label="Niche" value={niche.label.split(" / ")[0]} />
      </div>

      {/* Rates table */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "14pt", fontWeight: 800, color: "#0a0a0a", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid #e5e5e5" }}>
          Harga per Konten
        </h2>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #0a0a0a" }}>
              <th style={{ textAlign: "left", padding: "8px 0", fontSize: "9pt", color: "#525252", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Jenis Konten</th>
              <th style={{ textAlign: "right", padding: "8px 0", fontSize: "9pt", color: "#525252", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Range</th>
              <th style={{ textAlign: "right", padding: "8px 0", fontSize: "9pt", color: "#525252", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Recommended</th>
            </tr>
          </thead>
          <tbody>
            {rates.map((r) => (
              <tr key={r.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                <td style={{ padding: "12px 0", fontSize: "11pt", color: "#0a0a0a", fontWeight: 600 }}>{r.label}</td>
                <td style={{ padding: "12px 0", fontSize: "10pt", color: "#737373", textAlign: "right" }}>{fmtRange(r.min, r.max)}</td>
                <td style={{ padding: "12px 0", fontSize: "12pt", color: "#0284c7", textAlign: "right", fontWeight: 800 }}>{fmt(r.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add-ons */}
      {(exclusivityOpt.pct > 0 || selectedAddons.length > 0) && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: "14pt", fontWeight: 800, color: "#0a0a0a", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid #e5e5e5" }}>
            Add-ons & Syarat
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {exclusivityOpt.pct > 0 && (
              <span style={{ padding: "6px 12px", background: "#f5f5f5", border: "1px solid #e5e5e5", borderRadius: 6, fontSize: "10pt", color: "#262626", fontWeight: 600 }}>
                {exclusivityOpt.label} (+{(exclusivityOpt.pct * 100).toFixed(0)}%)
              </span>
            )}
            {selectedAddons.map((id) => {
              const a = OTHER_ADDONS.find((x) => x.id === id);
              return a ? (
                <span key={id} style={{ padding: "6px 12px", background: "#f5f5f5", border: "1px solid #e5e5e5", borderRadius: 6, fontSize: "10pt", color: "#262626", fontWeight: 600 }}>
                  {a.label} (+{(a.pct * 100).toFixed(0)}%)
                </span>
              ) : null;
            })}
          </div>
          <p style={{ fontSize: "9pt", color: "#737373", marginTop: 12, fontStyle: "italic" }}>
            Total multiplier: ×{addonMult.toFixed(2)} sudah dimasukkan dalam harga di atas.
          </p>
        </div>
      )}

      {/* Why work with me */}
      {topRateMax > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: "14pt", fontWeight: 800, color: "#0a0a0a", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid #e5e5e5" }}>
            Kenapa Worth It untuk Brand
          </h2>
          <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
            <ValueBox label="Cost per View" value={`Rp ${costPerView.toFixed(0)}`} />
            <ValueBox label="ER" value={`${mainER.toFixed(2)}%`} hint={erTier.label} />
            <ValueBox label="Reach Equivalent (Ads)" value={fmt(adsCostForSameReach)} hint="Meta/TikTok CPM" />
          </div>
          <p style={{ fontSize: "10pt", color: "#262626", lineHeight: 1.7 }}>
            Untuk mendapatkan reach yang setara ({mainViews.toLocaleString("id-ID")} views), brand butuh budget paid ads sekitar <strong style={{ color: "#0284c7" }}>{fmt(adsCostForSameReach)}</strong> — tanpa trust, autoritas, dan koneksi yang creator bawa. Konten organik juga punya value evergreen yang terus jalan setelah posting, dengan konversi 2–5× lebih tinggi dari iklan biasa.
          </p>
        </div>
      )}

      {/* Footer */}
      <div style={{ borderTop: "1px solid #e5e5e5", paddingTop: 16, marginTop: 36, fontSize: "9pt", color: "#a3a3a3", lineHeight: 1.6 }}>
        <p style={{ margin: 0 }}>
          Rate ini valid hingga 60 hari dari tanggal di atas. Harga dapat dinegosiasikan tergantung scope deliverable, exclusivity, dan usage rights.
          {data.creatorEmail && ` Untuk inquiry, hubungi ${data.creatorEmail}.`}
        </p>
        <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: "8pt" }}>
          Generated with Rate Card Calculator
        </p>
      </div>
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div style={{ flex: 1, padding: "10px 12px", background: "#fafafa", border: "1px solid #e5e5e5", borderRadius: 6 }}>
      <div style={{ fontSize: "8pt", color: "#a3a3a3", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: "11pt", color: "#0a0a0a", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function ValueBox({ label, value, hint }) {
  return (
    <div style={{ flex: 1, padding: "14px 16px", background: "#f0f9ff", border: "1px solid #7dd3fc", borderRadius: 8 }}>
      <div style={{ fontSize: "8pt", color: "#0284c7", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: "14pt", color: "#0a0a0a", fontWeight: 800 }}>{value}</div>
      {hint && <div style={{ fontSize: "8pt", color: "#737373", marginTop: 2 }}>{hint}</div>}
    </div>
  );
}

// ── MAIN APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({
    platform: "",
    igFollowers: 0, igViews: 0, igLikes: 0, igComments: 0, igShares: 0, igSaves: 0,
    tkFollowers: 0, tkViews: 0, tkLikes: 0, tkComments: 0, tkShares: 0, tkFavorites: 0,
    niche: "",
    contentTypes: [],
    exclusivity: "none",
    addons: [],
    creatorName: "",
    creatorHandle: "",
    creatorEmail: "",
  });

  const canNext = () => {
    if (step === 0) return !!data.platform;
    if (step === 1) {
      if (data.platform === "ig") return data.igFollowers > 0;
      if (data.platform === "tiktok") return data.tkFollowers > 0;
      return data.igFollowers > 0 && data.tkFollowers > 0;
    }
    if (step === 2) return !!data.niche;
    if (step === 3) return (data.contentTypes || []).length > 0;
    return true;
  };

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const stepComponents = [
    <StepPlatform data={data} setData={setData} />,
    <StepStats data={data} setData={setData} />,
    <StepNiche data={data} setData={setData} />,
    <StepContent data={data} setData={setData} />,
    <StepResult data={data} setData={setData} setStep={setStep} />,
    <StepPDF data={data} setData={setData} setStep={setStep} />,
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#fafafa",
        fontFamily: "'DM Sans', 'Sora', sans-serif",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "24px 16px 80px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d4d4d4; border-radius: 2px; }

        /* PDF / Print-only layout */
        .print-only { display: none; }
        @media print {
          @page { margin: 0; size: A4; }
          body { margin: 0; }
          .screen-only { display: none !important; }
          .print-only { display: block !important; }
        }
      `}</style>

      <PrintLayout data={data} />

      <div className="screen-only" style={{ width: "100%", maxWidth: 480 }}>
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 16px",
            borderRadius: 99,
            background: "rgba(125,211,252,0.08)",
            border: "1px solid rgba(125,211,252,0.2)",
            marginBottom: 16,
          }}>
            <span style={{ fontSize: 14 }}>💰</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#0284c7", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Rate Card Calculator
            </span>
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0a0a0a", margin: 0, lineHeight: 1.2 }}>
            Berapa nilai<br />
            <span style={{ color: "#0284c7" }}>kontenmu?</span>
          </h1>
        </div>

        {/* Progress */}
        <ProgressBar step={step} total={STEPS.length} onStepClick={setStep} />

        {/* Step content */}
        <div style={{ marginBottom: 24 }}>
          {stepComponents[step]}
        </div>

        {/* Navigation */}
        <div style={{ display: "flex", gap: 12 }}>
          {step > 0 && (
            <button
              onClick={back}
              style={{
                flex: step >= 4 ? "0 0 auto" : 1,
                padding: "14px",
                borderRadius: 12,
                background: "#f5f5f5",
                border: "1px solid #e5e5e5",
                color: "#525252",
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              ← Kembali
            </button>
          )}
          {step < 4 && (
            <button
              onClick={next}
              disabled={!canNext()}
              style={{
                flex: 1,
                padding: "14px",
                borderRadius: 12,
                background: canNext() ? "#0284c7" : "#f5f5f5",
                border: "none",
                color: canNext() ? "#ffffff" : "#a3a3a3",
                fontWeight: 800,
                fontSize: 14,
                cursor: canNext() ? "pointer" : "not-allowed",
                fontFamily: "inherit",
                transition: "all 0.2s",
                letterSpacing: "0.02em",
                boxShadow: canNext() ? "0 4px 12px rgba(2,132,199,0.25)" : "none",
              }}
            >
              {step === 3 ? "Lihat Rate Card →" : "Lanjut →"}
            </button>
          )}
          {step >= 4 && (
            <button
              onClick={() => { setStep(0); setData({ platform: "", igFollowers: 0, igViews: 0, igLikes: 0, igComments: 0, igShares: 0, igSaves: 0, tkFollowers: 0, tkViews: 0, tkLikes: 0, tkComments: 0, tkShares: 0, tkFavorites: 0, niche: "", contentTypes: [], exclusivity: "none", addons: [], creatorName: "", creatorHandle: "", creatorEmail: "" }); }}
              style={{
                flex: 1,
                padding: "14px",
                borderRadius: 12,
                background: "#0284c7",
                border: "none",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "inherit",
                letterSpacing: "0.02em",
              }}
            >
              🔄 Hitung Ulang
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
