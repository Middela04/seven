import { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

const PROMPTS = [
  "What's something you believe that most people would disagree with?",
  "What does love actually mean to you?",
  "What's the last thing that made you cry?",
  "What's a version of yourself you've had to let go of?",
  "What do you need more of in your life right now?",
  "What's something you're still figuring out?",
  "What would you do if you weren't afraid?",
  "What's something you've never told a stranger but want to?",
  "What does home feel like to you?",
  "When do you feel most like yourself?",
  "What's your biggest green flag in another person?",
  "What's one thing you wish people understood about you?",
  "What are you currently healing from?",
  "What's a small thing that brings you genuine joy?",
  "What do you think happens after we die?",
  "What's your love language — and do you actually believe in them?",
  "When did you last feel truly seen by someone?",
  "What's the bravest thing you've ever done?",
];

const SCREEN = {
  SPLASH: "splash", LOGIN: "login", PROFILE: "profile", PREFERENCES: "preferences",
  QUEUE: "queue", MATCH: "match", CALL: "call", TIMESUP: "timesup", DM: "dm", REPORT: "report",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#000;overflow-x:hidden;}
  @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
  @keyframes bounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-7px)}}
  @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
  @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
  @keyframes glow{0%,100%{box-shadow:0 0 14px #FFD700aa}50%{box-shadow:0 0 32px #FFD700,0 0 56px #FFD700aa}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
`;

// ── Shared components ─────────────────────────────────────────────────────────
const Btn = ({ children, onClick, color = "#FFD700", textColor = "#000", style = {}, icon, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      width: "100%", padding: "17px 24px", borderRadius: 50,
      background: disabled ? "#1a1a1a" : color,
      color: disabled ? "#444" : textColor,
      fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 700,
      letterSpacing: 1.5, border: "none", cursor: disabled ? "default" : "pointer",
      display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
      transition: "all 0.15s", ...style,
    }}
    onMouseDown={e => !disabled && (e.currentTarget.style.transform = "scale(0.97)")}
    onMouseUp={e => (e.currentTarget.style.transform = "scale(1)")}
  >
    {icon && <span style={{ fontSize: 17 }}>{icon}</span>}
    {children}
  </button>
);

const SevenLogo = ({ size = 1, glowing = false }) => (
  <div style={{ textAlign: "center", display: "inline-block" }}>
    <div style={{
      width: 80 * size, height: 22 * size, borderRadius: 50,
      border: `${3 * size}px solid #FFD700`, margin: "0 auto", marginBottom: -8 * size,
      boxShadow: glowing ? "0 0 20px #FFD700,0 0 40px #FFD700aa" : "none",
      animation: glowing ? "glow 2s infinite" : "none",
    }} />
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 * size }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 * size, alignItems: "flex-end" }}>
        {[1, 0.85, 0.7].map((w, i) => (
          <div key={i} style={{ width: 38 * size * w, height: 5 * size, background: "#fff", borderRadius: 2, transform: `rotate(${-5 + i * 3}deg)` }} />
        ))}
      </div>
      <div style={{ fontSize: 72 * size, fontWeight: 900, color: "#fff", lineHeight: 1, letterSpacing: -2 }}>7</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 * size, alignItems: "flex-start" }}>
        {[1, 0.85, 0.7].map((w, i) => (
          <div key={i} style={{ width: 38 * size * w, height: 5 * size, background: "#fff", borderRadius: 2, transform: `rotate(${5 - i * 3}deg)` }} />
        ))}
      </div>
    </div>
  </div>
);

// ── SPLASH ────────────────────────────────────────────────────────────────────
function SplashScreen({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("INITIALISING");
  useEffect(() => {
    let p = 0;
    const iv = setInterval(() => {
      p += 2; setProgress(p);
      if (p === 40) setPhase("CONNECTING");
      if (p === 80) setPhase("READY");
      if (p >= 100) { clearInterval(iv); setTimeout(onDone, 500); }
    }, 28);
    return () => clearInterval(iv);
  }, []);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36, padding: 40, animation: "fadeUp 0.6s ease" }}>
      <div style={{ animation: "float 3s ease-in-out infinite" }}><SevenLogo size={1.1} /></div>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#fff", fontSize: 34, fontWeight: 900, letterSpacing: 8 }}>SEVEN</div>
        <div style={{ color: "#555", fontSize: 11, letterSpacing: 5, marginTop: 6 }}>DIVINE CONNECTIONS</div>
      </div>
      <div style={{ width: "100%", maxWidth: 260 }}>
        <div style={{ height: 3, background: "#111", borderRadius: 2, overflow: "hidden", marginBottom: 12 }}>
          <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg,#3B82F6,#60a5fa)", borderRadius: 2, transition: "width 0.03s linear" }} />
        </div>
        <div style={{ color: "#FFD700", fontSize: 10, letterSpacing: 4, textAlign: "center" }}>• {phase} •</div>
      </div>
      <div style={{ position: "absolute", bottom: 48, color: "#333", fontSize: 10, letterSpacing: 4 }}>SECURE ACCESS</div>
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const handle = () => {
    if (!email.endsWith(".edu")) { setError("Must use a .edu email address"); setShake(true); setTimeout(() => setShake(false), 500); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    onLogin(email);
  };
  const inp = { width: "100%", padding: "15px 18px", background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 14, color: "#fff", fontSize: 15, fontFamily: "'DM Sans',sans-serif", outline: "none" };
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "56px 28px 40px", animation: "fadeUp 0.4s ease" }}>
      <div style={{ textAlign: "center", marginBottom: 44 }}>
        <SevenLogo size={0.65} />
        <div style={{ color: "#fff", fontSize: 24, fontWeight: 900, letterSpacing: 5, marginTop: 14 }}>SEVEN</div>
        <div style={{ color: "#444", fontSize: 11, letterSpacing: 4, marginTop: 4 }}>DIVINE CONNECTIONS</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 7 }}>STUDENT EMAIL</div>
          <input style={{ ...inp, animation: shake ? "shake 0.4s" : "none" }} placeholder="you@university.edu" value={email} onChange={e => { setEmail(e.target.value); setError(""); }} type="email" />
        </div>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 7 }}>PASSWORD</div>
          <input style={inp} placeholder="••••••••" value={password} onChange={e => { setPassword(e.target.value); setError(""); }} type="password" onKeyDown={e => e.key === "Enter" && handle()} />
        </div>
        {error && <div style={{ color: "#ff5555", fontSize: 12, textAlign: "center" }}>{error}</div>}
        <div style={{ marginTop: 10 }}><Btn onClick={handle}>ENTER THE HEAVENS ✦</Btn></div>
        <div style={{ textAlign: "center", color: "#333", fontSize: 11, marginTop: 4 }}>Only .edu emails · Ages 18+</div>
      </div>
    </div>
  );
}

// ── PROFILE ───────────────────────────────────────────────────────────────────
function ProfileScreen({ email, existing, onDone, onBack }) {
  const [name, setName] = useState(existing?.name || "");
  const [age, setAge] = useState(existing?.age || "");
  const [gender, setGender] = useState(existing?.gender || "");
  const [seeking, setSeeking] = useState(existing?.seeking || []);
  const [photo, setPhoto] = useState(existing?.photo || null);
  const fileRef = useRef(null);
  const isEdit = !!existing;
  const inp = { width: "100%", padding: "14px 16px", background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 12, color: "#fff", fontSize: 15, fontFamily: "'DM Sans',sans-serif", outline: "none" };
  const chip = active => ({ padding: "9px 18px", borderRadius: 50, border: `1.5px solid ${active ? "#FFD700" : "#222"}`, background: active ? "#FFD70015" : "transparent", color: active ? "#FFD700" : "#555", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" });
  const ok = name && age && gender && seeking.length > 0;
  const handlePhoto = e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPhoto(ev.target.result);
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "44px 26px 28px", overflowY: "auto", animation: "fadeUp 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
        {isEdit && <div onClick={onBack} style={{ color: "#FFD700", cursor: "pointer", fontSize: 20, opacity: 0.8 }}>←</div>}
        <div>
          <div style={{ color: "#fff", fontSize: 22, fontWeight: 800 }}>{isEdit ? "Edit your soul" : "Create your soul"}</div>
          <div style={{ color: "#444", fontSize: 12, marginTop: 4 }}>{email}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div onClick={() => fileRef.current?.click()} style={{ width: 88, height: 88, borderRadius: "50%", border: "2.5px solid #FFD700", background: "#0d0d0d", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden", flexShrink: 0 }}>
            {photo ? <img src={photo} alt="profile" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> :
              <div style={{ textAlign: "center" }}><div style={{ fontSize: 28 }}>📷</div><div style={{ color: "#555", fontSize: 10, marginTop: 4 }}>ADD</div></div>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhoto} />
          <div>
            <div style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>Profile Photo</div>
            <div style={{ color: "#555", fontSize: 12, marginTop: 4, lineHeight: 1.4 }}>Shown to your match after the call.</div>
            {photo && <div onClick={() => setPhoto(null)} style={{ color: "#ff5555", fontSize: 11, marginTop: 6, cursor: "pointer" }}>Remove photo</div>}
          </div>
        </div>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 8 }}>YOUR NAME</div>
          <input style={inp} placeholder="First name" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 8 }}>AGE</div>
          <input style={inp} placeholder="18+" value={age} onChange={e => setAge(e.target.value)} type="number" min="18" />
        </div>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 10 }}>I AM A</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["Man", "Woman", "Non-binary", "Other"].map(g => (
              <div key={g} style={chip(gender === g)} onClick={() => setGender(g)}>{g}</div>
            ))}
          </div>
        </div>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 10 }}>INTERESTED IN</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["Men", "Women", "Everyone"].map(s => (
              <div key={s} style={chip(seeking.includes(s))} onClick={() => setSeeking(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s])}>{s}</div>
            ))}
          </div>
        </div>
        <Btn onClick={() => ok && onDone({ name, age, gender, seeking, photo })} disabled={!ok}>
          {isEdit ? "SAVE CHANGES ✦" : "ASCEND ✦"}
        </Btn>
      </div>
    </div>
  );
}

// ── PREFERENCES ───────────────────────────────────────────────────────────────
function PreferencesScreen({ onDone, onBack }) {
  const [prefs, setPrefs] = useState({ ageMin: 18, ageMax: 26, sex: [], religion: [], ethnicity: [] });
  const toggle = (key, val) => setPrefs(p => ({ ...p, [key]: p[key].includes(val) ? p[key].filter(x => x !== val) : [...p[key], val] }));
  const pools = {
    sex: { Man: 48, Woman: 46, "Non-binary": 4, Other: 2 },
    religion: { Christian: 25, Jewish: 5, Muslim: 10, Hindu: 6, Buddhist: 4, Agnostic: 7, Spiritual: 8, Atheist: 10, Other: 5 },
    ethnicity: { "East Asian": 12, "South Asian": 8, Latino: 9, "Middle Eastern": 6, "African": 8, European: 16, "Black/African American": 11, "Pacific Islander": 3, Other: 7 },
  };
  const calcMatch = () => {
    let pct = 100;
    const coreOverlap = Math.max(0, Math.min(prefs.ageMax, 23) - Math.max(prefs.ageMin, 18));
    const extOverlap = Math.max(0, Math.min(prefs.ageMax, 30) - Math.max(prefs.ageMin, 24));
    const oldOverlap = Math.max(0, prefs.ageMax - Math.max(prefs.ageMin, 31));
    const agePct = (coreOverlap * 0.78 + extOverlap * 0.18 + oldOverlap * 0.04) / 6;
    pct *= Math.max(agePct, 0.02);
    ["sex", "religion", "ethnicity"].forEach(key => {
      if (prefs[key].length === 0) return;
      const total = prefs[key].reduce((s, v) => s + (pools[key][v] || 0), 0);
      pct *= (total / 100);
    });
    return Math.min(Math.round(pct), 99);
  };
  const match = calcMatch();
  const matchColor = match >= 50 ? "#4ade80" : match >= 25 ? "#FFD700" : "#ff4444";
  const matchLabel = match >= 50 ? "Great pool size" : match >= 25 ? "Limited matches" : "Very few matches";
  const chip = (key, val) => {
    const active = prefs[key].includes(val);
    return <div key={val} onClick={() => toggle(key, val)} style={{ padding: "8px 16px", borderRadius: 50, border: `1.5px solid ${active ? "#FFD700" : "#222"}`, background: active ? "#FFD70015" : "transparent", color: active ? "#FFD700" : "#555", fontSize: 13, fontWeight: active ? 600 : 400, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>{val}</div>;
  };
  const Section = ({ label, children }) => (
    <div>
      <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 10 }}>{label}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{children}</div>
    </div>
  );
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "44px 26px 28px", overflowY: "auto", animation: "fadeUp 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <div onClick={onBack} style={{ color: "#FFD700", cursor: "pointer", fontSize: 20, opacity: 0.8 }}>←</div>
        <div>
          <div style={{ color: "#fff", fontSize: 22, fontWeight: 800 }}>Match Preferences</div>
          <div style={{ color: "#444", fontSize: 12, marginTop: 3 }}>Filter who you'd like to meet</div>
        </div>
      </div>
      <div style={{ background: "#0d0d0d", border: `1.5px solid ${matchColor}44`, borderRadius: 18, padding: "16px 20px", marginBottom: 24, marginTop: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: 3 }}>ESTIMATED MATCHES</div>
            <div style={{ color: matchColor, fontSize: 13, marginTop: 3, fontWeight: 600 }}>{matchLabel}</div>
          </div>
          <div style={{ fontSize: 36, fontWeight: 900, color: matchColor, transition: "color 0.4s" }}>{match}%</div>
        </div>
        <div style={{ height: 8, background: "#1a1a1a", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${match}%`, background: `linear-gradient(90deg,${matchColor}88,${matchColor})`, borderRadius: 4, transition: "width 0.5s ease" }} />
        </div>
        <div style={{ color: "#444", fontSize: 11, marginTop: 8 }}>of current Seven users fit your filters</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div>
          <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 10 }}>AGE RANGE</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {[["MIN", "ageMin", 18, prefs.ageMax - 1], ["MAX", "ageMax", prefs.ageMin + 1, 60]].map(([label, key, lo, hi]) => (
              <div key={key} style={{ background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 12, padding: "10px 14px", flex: 1, textAlign: "center" }}>
                <div style={{ color: "#555", fontSize: 9, letterSpacing: 2, marginBottom: 6 }}>{label}</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <div onClick={() => setPrefs(p => ({ ...p, [key]: Math.max(lo, p[key] - 1) }))} style={{ width: 28, height: 28, borderRadius: "50%", border: "1.5px solid #333", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#888", fontSize: 16, userSelect: "none" }}>−</div>
                  <div style={{ color: "#FFD700", fontSize: 22, fontWeight: 700, minWidth: 28, textAlign: "center" }}>{prefs[key]}</div>
                  <div onClick={() => setPrefs(p => ({ ...p, [key]: Math.min(hi, p[key] + 1) }))} style={{ width: 28, height: 28, borderRadius: "50%", border: "1.5px solid #333", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#888", fontSize: 16, userSelect: "none" }}>+</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ color: "#444", fontSize: 11, marginTop: 6 }}>Ages {prefs.ageMin}–{prefs.ageMax} · leave wide for more matches</div>
        </div>
        <Section label="SEX (empty = any)">{Object.keys(pools.sex).map(v => chip("sex", v))}</Section>
        <Section label="RELIGION (empty = any)">{Object.keys(pools.religion).map(v => chip("religion", v))}</Section>
        <Section label="ETHNICITY (empty = any)">{Object.keys(pools.ethnicity).map(v => chip("ethnicity", v))}</Section>
        <div style={{ background: "#0d0d0d", border: "1px solid #1a1a1a", borderRadius: 14, padding: "14px 18px", display: "flex", gap: 12 }}>
          <div style={{ fontSize: 18 }}>ℹ️</div>
          <div style={{ color: "#555", fontSize: 12, lineHeight: 1.5 }}>Filters are preferences, not guarantees. Leaving a category empty means you're open to everyone.</div>
        </div>
        <Btn onClick={() => onDone(prefs)}>SAVE & CONTINUE ✦</Btn>
      </div>
    </div>
  );
}

// ── QUEUE ─────────────────────────────────────────────────────────────────────
function QueueScreen({ user, socket, onMatch, onEditProfile }) {
  const [dots, setDots] = useState(0);
  const [pct, setPct] = useState(8);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const pctTimer = useRef(null);

  useEffect(() => {
    if (!socket) return;
    // Remove any stale listeners before re-registering
    socket.off("match_found");
    socket.emit("join_queue", user);
    socket.once("match_found", onMatch);
    const dotIv = setInterval(() => setDots(x => (x + 1) % 4), 500);
    pctTimer.current = setInterval(() => setPct(x => Math.min(x + Math.random() * 1.5, 93)), 800);
    return () => {
      socket.off("match_found", onMatch);
      socket.emit("leave_queue");
      clearInterval(dotIv);
      clearInterval(pctTimer.current);
    };
  }, [socket, onMatch]);

  const goToInvite = async () => {
    socket?.emit("leave_queue");
    clearInterval(pctTimer.current);
    setShowInvite(true);
    try {
      const res = await fetch(`${BACKEND_URL}/invite`, { method: "POST" });
      const data = await res.json();
      setInviteLink(`${window.location.origin}?invite=${data.inviteCode}`);
      socket?.emit("host_invite", { inviteCode: data.inviteCode, user });
    } catch {
      setInviteLink("Error — check backend connection");
    }
  };

  const goBack = () => {
    setShowInvite(false); setPct(8);
    socket?.emit("join_queue", user);
    pctTimer.current = setInterval(() => setPct(x => Math.min(x + Math.random() * 1.5, 93)), 800);
  };

  const copy = () => { navigator.clipboard?.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const HelpModal = () => (
    <div style={{ position: "absolute", inset: 0, background: "#000000cc", backdropFilter: "blur(8px)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, animation: "fadeUp 0.3s ease" }}>
      <div style={{ background: "#0d0d0d", border: "1px solid #2a2a2a", borderRadius: 24, padding: "28px 24px", width: "100%", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ color: "#fff", fontWeight: 900, fontSize: 17, letterSpacing: 2 }}>HOW IT WORKS</div>
          <div onClick={() => setShowHelp(false)} style={{ color: "#555", cursor: "pointer", fontSize: 22 }}>✕</div>
        </div>
        {[
          { icon: "🕊️", title: "Divine Matching", body: "AI matches you with another college student based on your preferences." },
          { icon: "⏱️", title: "7 Minutes", body: "You get 7 minutes on live video — no filters, just real conversation." },
          { icon: "📖", title: "Prompt Deck", body: "Tap ⊞ during the call to draw a deep question for both of you." },
          { icon: "💬", title: "After the Call", body: "DM them, meet again, or pass. No pressure." },
          { icon: "⭐", title: "Karma Score", body: "Be kind, be genuine. Your score reflects how others experience you." },
        ].map(({ icon, title, body }) => (
          <div key={title} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{ fontSize: 20, flexShrink: 0 }}>{icon}</div>
            <div>
              <div style={{ color: "#FFD700", fontWeight: 700, fontSize: 13, marginBottom: 3 }}>{title}</div>
              <div style={{ color: "#888", fontSize: 12, lineHeight: 1.5 }}>{body}</div>
            </div>
          </div>
        ))}
        <Btn onClick={() => setShowHelp(false)}>GOT IT ✦</Btn>
      </div>
    </div>
  );

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 32px", gap: 28, animation: "fadeUp 0.4s ease", position: "relative" }}>
      <div style={{ position: "absolute", top: 18, left: 20, display: "flex", alignItems: "center", gap: 10 }}>
        <div onClick={onEditProfile} style={{ width: 38, height: 38, borderRadius: "50%", border: "2px solid #FFD700", background: "#0d0d0d", overflow: "hidden", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
          {user?.photo ? <img src={user.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : "🧑"}
        </div>
        <div onClick={onEditProfile} style={{ color: "#FFD700", fontSize: 11, cursor: "pointer", fontWeight: 600 }}>{user?.name} ✏️</div>
      </div>
      <div onClick={() => setShowHelp(true)} style={{ position: "absolute", top: 20, right: 20, width: 34, height: 34, borderRadius: "50%", border: "1.5px solid #333", background: "#111", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#666", fontSize: 16, fontWeight: 800 }}>?</div>
      {showHelp && <HelpModal />}

      {showInvite && (
        <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, marginBottom: -10 }}>
          <div onClick={goBack} style={{ color: "#FFD700", cursor: "pointer", fontSize: 20 }}>←</div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>INVITE A FRIEND</div>
        </div>
      )}

      <div style={{ animation: "pulse 2.5s ease-in-out infinite" }}><SevenLogo size={1.1} glowing /></div>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#fff", fontSize: 28, fontWeight: 800, lineHeight: 1.2 }}>
          {showInvite ? <>"Send the link,<br />they'll descend…"</> : <>Matches are made<br />in Heaven…</>}
        </div>
        <div style={{ color: "#555", fontSize: 11, letterSpacing: 3, marginTop: 10 }}>
          {showInvite ? "WAITING FOR YOUR FRIEND" : "OUR AI ANGELS ARE AT WORK"}
        </div>
      </div>

      {!showInvite ? (
        <div style={{ width: "100%", maxWidth: 300 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ color: "#ccc", fontSize: 13, display: "flex", alignItems: "center", gap: 7 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#3B82F6", boxShadow: "0 0 6px #3B82F6" }} />
              Finding your match{".".repeat(dots)}
            </div>
            <div style={{ color: "#3B82F6", fontWeight: 700, fontSize: 13 }}>{Math.round(pct)}%</div>
          </div>
          <div style={{ height: 3, background: "#111", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg,#3B82F6,#60a5fa)", borderRadius: 2, transition: "width 0.7s ease" }} />
          </div>
        </div>
      ) : (
        <div style={{ width: "100%", background: "#0d0d0d", border: "1px solid #2a2a2a", borderRadius: 18, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ color: "#FFD700", fontSize: 11, letterSpacing: 3, textAlign: "center" }}>✦ SHARE THIS LINK ✦</div>
          <div style={{ background: "#000", border: "1px solid #FFD70033", borderRadius: 10, padding: "11px 14px", color: "#FFD700", fontSize: 12, wordBreak: "break-all", textAlign: "center", userSelect: "all" }}>{inviteLink || "Generating…"}</div>
          <Btn onClick={copy} color={copied ? "#4ade80" : "#FFD700"} disabled={!inviteLink}>{copied ? "✓ COPIED!" : "📋 COPY LINK"}</Btn>
          <div style={{ color: "#444", fontSize: 12, textAlign: "center" }}>Waiting for your friend to join…</div>
          <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
            {[0, 1, 2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#FFD700", animation: `bounce 1.2s ${i * 0.2}s infinite` }} />)}
          </div>
        </div>
      )}

      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
        {!showInvite && <Btn onClick={goToInvite} color="transparent" textColor="#666" style={{ border: "1px solid #222", fontSize: 12 }}>INVITE A FRIEND INSTEAD</Btn>}
        {showInvite
          ? <Btn onClick={goBack} color="transparent" textColor="#444" style={{ border: "1px solid #1a1a1a", fontSize: 12 }}>← BACK TO QUEUE</Btn>
          : <Btn onClick={() => socket?.emit("leave_queue")} color="transparent" textColor="#444" style={{ border: "1px solid #1a1a1a", fontSize: 12 }}>CANCEL SEARCH</Btn>
        }
      </div>
    </div>
  );
}

// ── MATCH ─────────────────────────────────────────────────────────────────────
function MatchScreen({ user, partner, roomId, socket, onAccept, onDecline }) {
  const [secs, setSecs] = useState(7);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (showHelp || secs <= 0) { if (secs <= 0) onDecline(); return; }
    const iv = setInterval(() => setSecs(s => s - 1), 1000);
    return () => clearInterval(iv);
  }, [secs, showHelp]);

  useEffect(() => {
    if (!socket) return;
    socket.on("partner_declined", onDecline);
    return () => socket.off("partner_declined", onDecline);
  }, [socket]);

  const pName = partner?.name || "Your Match";
  const pEmoji = partner?.emoji || "🧑‍🦰";

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "44px 28px 36px", animation: "fadeUp 0.4s ease", position: "relative" }}>
      <div onClick={() => setShowHelp(true)} style={{ position: "absolute", top: 20, right: 20, width: 34, height: 34, borderRadius: "50%", border: "1.5px solid #333", background: "#111", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#666", fontSize: 16, fontWeight: 800 }}>?</div>

      {showHelp && (
        <div style={{ position: "absolute", inset: 0, background: "#000000cc", backdropFilter: "blur(8px)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, animation: "fadeUp 0.3s ease" }}>
          <div style={{ background: "#0d0d0d", border: "1px solid #2a2a2a", borderRadius: 24, padding: "28px 24px", width: "100%", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ color: "#fff", fontWeight: 900, fontSize: 17, letterSpacing: 2 }}>HOW IT WORKS</div>
              <div onClick={() => setShowHelp(false)} style={{ color: "#555", cursor: "pointer", fontSize: 22 }}>✕</div>
            </div>
            {[
              { icon: "⏱️", title: "7 Minutes", body: "You get 7 minutes on live video — real conversation, no scripts." },
              { icon: "📖", title: "Prompt Deck", body: "Tap ⊞ during the call to draw a question for both of you." },
              { icon: "💬", title: "After the Call", body: "DM them, meet again, or pass. Timer pauses while you read this 😉" },
            ].map(({ icon, title, body }) => (
              <div key={title} style={{ display: "flex", gap: 12 }}>
                <div style={{ fontSize: 20, flexShrink: 0 }}>{icon}</div>
                <div>
                  <div style={{ color: "#FFD700", fontWeight: 700, fontSize: 13, marginBottom: 3 }}>{title}</div>
                  <div style={{ color: "#888", fontSize: 12, lineHeight: 1.5 }}>{body}</div>
                </div>
              </div>
            ))}
            <Btn onClick={() => setShowHelp(false)}>GOT IT — RESUME TIMER ✦</Btn>
          </div>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", width: "100%", marginBottom: 36 }}>
        <div onClick={() => { socket?.emit("decline_match", { roomId }); onDecline(); }} style={{ color: "#fff", cursor: "pointer", fontSize: 20, opacity: 0.5 }}>✕</div>
        <div style={{ color: "#fff", fontWeight: 800, fontSize: 14, letterSpacing: 3, flex: 1, textAlign: "center" }}>A MATCH DESCENDS!</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 36, position: "relative", width: "100%" }}>
        {[{ photo: user?.photo, emoji: "🧑", label: "SOUL 1" }, { photo: null, emoji: pEmoji, label: "SOUL 2" }].map((s, i) => (
          <div key={i} style={{ position: "relative", margin: "0 14px" }}>
            <div style={{ width: 108, height: 108, borderRadius: "50%", background: "linear-gradient(135deg,#1a1a2a,#2a2a3a)", border: "2.5px solid #FFD700", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, animation: "glow 2.5s infinite", overflow: "hidden" }}>
              {s.photo ? <img src={s.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span>{s.emoji}</span>}
            </div>
            <div style={{ position: "absolute", bottom: -13, left: "50%", transform: "translateX(-50%)", background: "#FFD700", color: "#000", fontSize: 9, fontWeight: 800, padding: "3px 10px", borderRadius: 20, whiteSpace: "nowrap", letterSpacing: 1 }}>{s.label}</div>
          </div>
        ))}
        <div style={{ position: "absolute", fontSize: 40, fontWeight: 900, color: "#ffffff10" }}>7</div>
      </div>

      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div style={{ color: "#FFD700", fontSize: 11, letterSpacing: 4, fontWeight: 700 }}>FATE HAS SPOKEN</div>
        <div style={{ color: "#fff", fontSize: 28, fontWeight: 800, marginTop: 8 }}>{user?.name} & {pName}</div>
        <div style={{ color: "#555", fontSize: 14, marginTop: 10, lineHeight: 1.6 }}>You have 7 seconds to accept<br />the divine connection.</div>
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ marginBottom: 22, textAlign: "center" }}>
        <div style={{ width: 58, height: 58, borderRadius: "50%", border: `3px solid ${showHelp ? "#FFD700" : secs <= 3 ? "#ff4444" : "#FFD700"}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto", background: showHelp ? "#FFD70022" : "transparent" }}>
          <div style={{ color: secs <= 3 && !showHelp ? "#ff4444" : "#FFD700", fontSize: 22, fontWeight: 900 }}>{showHelp ? "⏸" : secs}</div>
        </div>
        <div style={{ color: "#444", fontSize: 9, letterSpacing: 2, marginTop: 6 }}>{showHelp ? "TIMER PAUSED" : "SECONDS TO DECIDE"}</div>
      </div>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
        <Btn onClick={() => { socket?.emit("accept_match", { roomId }); onAccept(); }} color="#FFD700" icon="✓">ACCEPT</Btn>
        <Btn onClick={() => { socket?.emit("decline_match", { roomId }); onDecline(); }} color="#3B82F6" textColor="#fff" icon="✕">DECLINE</Btn>
      </div>
    </div>
  );
}

// ── LIVE CALL (Daily.co) ──────────────────────────────────────────────────────
function CallScreen({ user, partner, roomUrl, roomId, token, socket, onEnd, onReport }) {
  const [timeLeft, setTimeLeft] = useState(7 * 60);
  const [prompt, setPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [used, setUsed] = useState([]);
  const [showWarning, setShowWarning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const frameRef = useRef(null);
  const callFrameRef = useRef(null);

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timerColor = timeLeft <= 60 ? "#ff4444" : "#FFD700";
  const pName = partner?.name || "Your Match";

  // Countdown
  useEffect(() => {
    if (timeLeft <= 0) { handleEnd(); return; }
    if (timeLeft === 60) setShowWarning(true);
    const iv = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(iv);
  }, [timeLeft]);

  // Load Daily.co
  useEffect(() => {
    if (!roomUrl || !frameRef.current) return;
    const script = document.createElement("script");
    script.src = "https://unpkg.com/@daily-co/daily-js";
    script.async = true;
    script.onload = () => {
      const frame = window.DailyIframe.createFrame(frameRef.current, {
        iframeStyle: { width: "100%", height: "100%", border: "none" },
        showLeaveButton: false,
        showFullscreenButton: false,
      });
      callFrameRef.current = frame;
      frame.join({ url: roomUrl, ...(token ? { token } : {}) }).catch(console.error);
    };
    document.head.appendChild(script);
    return () => {
      callFrameRef.current?.destroy();
      try { document.head.removeChild(script); } catch { }
    };
  }, [roomUrl]);

  useEffect(() => {
    if (!socket) return;
    const bye = () => handleEnd();
    socket.on("partner_disconnected", bye);
    socket.on("call_ended", bye);
    return () => { socket.off("partner_disconnected", bye); socket.off("call_ended", bye); };
  }, [socket]);

  const handleEnd = useCallback(() => {
    callFrameRef.current?.leave();
    socket?.emit("call_ended", { roomId });
    onEnd();
  }, [roomId, socket, onEnd]);

  const drawPrompt = () => {
    const avail = PROMPTS.filter(p => !used.includes(p));
    if (!avail.length) return;
    const p = avail[Math.floor(Math.random() * avail.length)];
    setPrompt(p); setUsed(u => [...u, p]); setShowPrompt(true);
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", background: "#000" }}>
      {/* Daily.co video frame */}
      <div ref={frameRef} style={{ flex: 1, minHeight: "55vh" }} />

      {/* Top HUD */}
      <div style={{ position: "absolute", top: 14, left: 14, right: 14, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#00000088", borderRadius: 20, padding: "6px 12px", backdropFilter: "blur(8px)" }}>
          <span style={{ color: "#FFD700" }}>✦</span>
          <span style={{ color: "#fff", fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>SEVEN</span>
        </div>
        <div style={{ background: timerColor, borderRadius: "50%", width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", border: "3px solid #000", boxShadow: timeLeft <= 60 ? "0 0 24px #ff4444aa" : "0 0 16px #FFD700aa", transition: "background 0.5s" }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: "#000", textAlign: "center", lineHeight: 1.1 }}>{mins}:{secs.toString().padStart(2, "0")}</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div onClick={onReport} style={{ background: "#3B82F6", borderRadius: "50%", width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 16, margin: "0 auto" }}>🛡</div>
          <div style={{ color: "#3B82F6", fontSize: 8, letterSpacing: 1, marginTop: 3, fontWeight: 700 }}>REPORT</div>
        </div>
      </div>

      {/* Live badge */}
      <div style={{ position: "absolute", top: 62, left: "50%", transform: "translateX(-50%)", background: "#00000088", backdropFilter: "blur(4px)", borderRadius: 20, padding: "3px 12px", zIndex: 10, display: "flex", alignItems: "center", gap: 5 }}>
        <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#ff4444", boxShadow: "0 0 6px #ff4444" }} />
        <span style={{ color: "#fff", fontSize: 10, letterSpacing: 3 }}>LIVE · {pName}</span>
      </div>

      {/* Controls */}
      <div style={{ height: 90, background: "#000", borderTop: "1px solid #111", display: "flex", alignItems: "center", justifyContent: "center", gap: 20, zIndex: 10 }}>
        <div onClick={() => { callFrameRef.current?.setLocalAudio(muted); setMuted(m => !m); }}
          style={{ background: muted ? "#ff4444" : "#111", borderRadius: "50%", width: 50, height: 50, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20, border: "1px solid #333" }}>
          {muted ? "🔇" : "🎤"}
        </div>
        <div onClick={handleEnd} style={{ background: "#ff4444", borderRadius: "50%", width: 60, height: 60, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 24, boxShadow: "0 4px 20px #ff444466" }}>📵</div>
        <div onClick={() => { callFrameRef.current?.setLocalVideo(camOff); setCamOff(c => !c); }}
          style={{ background: camOff ? "#ff4444" : "#111", borderRadius: "50%", width: 50, height: 50, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20, border: "1px solid #333" }}>
          {camOff ? "📷" : "📹"}
        </div>
        <div onClick={drawPrompt} style={{ background: "#3B82F6", borderRadius: 12, width: 46, height: 46, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20 }}>⊞</div>
      </div>

      {/* 1 min warning */}
      {showWarning && (
        <div onClick={() => setShowWarning(false)} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 20, background: "#00000066" }}>
          <div style={{ background: "rgba(255,68,68,0.9)", backdropFilter: "blur(12px)", borderRadius: 18, padding: "20px 30px", textAlign: "center", animation: "fadeUp 0.3s ease" }}>
            <div style={{ color: "#fff", fontWeight: 900, fontSize: 20 }}>⏰ 1 Minute Left!</div>
            <div style={{ color: "#ffcccc", fontSize: 13, marginTop: 6 }}>Make it count · tap to dismiss</div>
          </div>
        </div>
      )}

      {/* Prompt card */}
      {showPrompt && prompt && (
        <div style={{ position: "absolute", bottom: 96, left: 14, right: 14, background: "#fff", borderRadius: 20, padding: "18px 18px 14px", boxShadow: "0 -8px 40px #000000bb", borderTop: "4px solid #FFD700", animation: "fadeUp 0.3s ease", zIndex: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>📖</span>
            <div style={{ color: "#aaa", fontSize: 10, fontWeight: 700, letterSpacing: 3 }}>QUESTION FOR BOTH</div>
          </div>
          <div style={{ color: "#000", fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{prompt}</div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
            <div onClick={() => setShowPrompt(false)} style={{ color: "#ccc", cursor: "pointer", fontSize: 18 }}>✕</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── TIME'S UP ─────────────────────────────────────────────────────────────────
function TimesUpScreen({ user, partner, onDM, onMeetAgain, onReject, onReport }) {
  const [timeLeft, setTimeLeft] = useState(7 * 60);
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const urgent = timeLeft <= 60;
  const karma = user?.karma ?? 72;
  const karmaColor = karma >= 70 ? "#4ade80" : karma >= 40 ? "#FFD700" : "#ff4444";
  const pEmoji = partner?.emoji || "🧑‍🦰";
  useEffect(() => {
    if (timeLeft <= 0) return;
    const iv = setInterval(() => setTimeLeft(t => Math.max(t - 1, 0)), 1000);
    return () => clearInterval(iv);
  }, [timeLeft]);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "36px 28px 28px", animation: "fadeUp 0.5s ease", overflowY: "auto" }}>
      <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 4 }}>DATING APP</div>
      <div style={{ color: "#fff", fontSize: 20, fontWeight: 900, letterSpacing: 5, marginBottom: 20 }}>SEVEN</div>
      <div style={{ width: "100%", background: "#0d0d0d", border: "1px solid #1a1a1a", borderRadius: 14, padding: "14px 18px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: 3 }}>YOUR KARMA SCORE</div>
            <div style={{ color: karmaColor, fontSize: 13, marginTop: 3, fontWeight: 600 }}>{karma >= 70 ? "✦ Great vibes!" : karma >= 40 ? "Keep being genuine ✨" : "Focus on kindness 🙏"}</div>
          </div>
          <div style={{ color: karmaColor, fontWeight: 900, fontSize: 18 }}>{karma}</div>
        </div>
        <div style={{ height: 6, background: "#1a1a1a", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${karma}%`, background: `linear-gradient(90deg,${karmaColor}aa,${karmaColor})`, borderRadius: 3 }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 20 }}>
        {[[mins.toString().padStart(2, "0"), "MINUTES"], [secs.toString().padStart(2, "0"), "SECONDS"]].map(([v, l]) => (
          <div key={l} style={{ background: urgent ? "#ff4444" : "#FFD700", borderRadius: 16, padding: "18px 24px", textAlign: "center", minWidth: 96, transition: "background 0.5s" }}>
            <div style={{ fontSize: 38, fontWeight: 900, color: "#000", lineHeight: 1 }}>{v}</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#00000066", letterSpacing: 2, marginTop: 4 }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "relative", marginBottom: 16 }}>
        <div style={{ width: 110, height: 110, borderRadius: "50%", background: "radial-gradient(ellipse,#2a1535,#080410)", border: "2.5px solid #FFD700", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46, animation: "glow 2s infinite" }}>{pEmoji}</div>
        <div style={{ position: "absolute", bottom: -12, left: "50%", transform: "translateX(-50%)", background: "#FFD700", color: "#000", fontSize: 9, fontWeight: 800, padding: "3px 12px", borderRadius: 20, whiteSpace: "nowrap", letterSpacing: 1 }}>ANGEL MATCH</div>
      </div>
      <div style={{ textAlign: "center", marginTop: 16, marginBottom: 8 }}>
        <div style={{ color: "#fff", fontSize: 30, fontWeight: 900 }}>{timeLeft <= 0 ? "Time is Up!" : "Choose Wisely…"}</div>
        <div style={{ color: "#555", fontSize: 14, marginTop: 8, lineHeight: 1.6 }}>The heavens have spoken. Make your choice.</div>
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
        <Btn onClick={onDM} color="#FFD700" icon="💬">DM</Btn>
        <Btn onClick={onMeetAgain} color="#3B82F6" textColor="#fff" icon="📹">MEET AGAIN</Btn>
        <Btn onClick={onReject} color="transparent" textColor="#fff" style={{ border: "1.5px solid #2a2a2a" }}>REJECT</Btn>
        <div onClick={onReport} style={{ textAlign: "center", color: "#ff6666", fontSize: 12, marginTop: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px", background: "#1a0505", border: "1px solid #ff444433", borderRadius: 12 }}>
          🚩 Report inappropriate behavior
        </div>
      </div>
    </div>
  );
}

// ── DM ────────────────────────────────────────────────────────────────────────
function DMScreen({ user, partner, roomId, socket, onBack }) {
  const pName = partner?.name || "Your Match";
  const pEmoji = partner?.emoji || "🧑‍🦰";
  const [messages, setMessages] = useState([{ from: pName, text: "That was really fun! 😊" }]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);

  useEffect(() => {
    if (!socket) return;
    const handler = ({ message }) => setMessages(m => [...m, { from: pName, text: message }]);
    socket.on("dm_message", handler);
    return () => socket.off("dm_message", handler);
  }, [socket, pName]);

  const send = async () => {
    if (!input.trim() || isTyping) return;
    const msg = input.trim(); setInput("");
    setMessages(m => [...m, { from: "me", text: msg }]);
    if (socket && roomId) { socket.emit("dm_message", { roomId, message: msg }); return; }
    // AI fallback for demo
    setIsTyping(true);
    try {
      const history = messages.map(m => ({ role: m.from === "me" ? "user" : "assistant", content: m.text }));
      history.push({ role: "user", content: msg });
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: `You are ${pName}, a college student who just had a 7-minute video date with ${user?.name || "someone"} on Seven. Be warm, genuine, a little flirty but tasteful. Keep replies short (1-3 sentences), natural texting style.`, messages: history }),
      });
      const data = await res.json();
      setMessages(m => [...m, { from: pName, text: data.content?.[0]?.text || "😊" }]);
    } catch { setMessages(m => [...m, { from: pName, text: "Sorry, lost signal 😅" }]); }
    finally { setIsTyping(false); }
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", animation: "fadeUp 0.4s ease" }}>
      <div style={{ padding: "14px 18px", borderBottom: "1px solid #111", display: "flex", alignItems: "center", gap: 12 }}>
        <div onClick={onBack} style={{ color: "#FFD700", cursor: "pointer", fontSize: 20 }}>←</div>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: "radial-gradient(#2a1535,#080410)", border: "2px solid #FFD700", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{pEmoji}</div>
        <div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>{pName}</div>
          <div style={{ color: "#4ade80", fontSize: 10, display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#4ade80" }} /> Online
          </div>
        </div>
        <div style={{ marginLeft: "auto", color: "#FFD700", fontSize: 10, letterSpacing: 2 }}>✦ DIVINE CONNECTION</div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "18px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ textAlign: "center", color: "#2a2a2a", fontSize: 10, letterSpacing: 3, marginBottom: 6 }}>✦ 7 MINUTES WELL SPENT ✦</div>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.from === "me" ? "flex-end" : "flex-start", animation: "fadeUp 0.3s ease" }}>
            <div style={{ maxWidth: "74%", padding: "11px 15px", borderRadius: m.from === "me" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", background: m.from === "me" ? "#FFD700" : "#111", color: m.from === "me" ? "#000" : "#fff", fontSize: 14, lineHeight: 1.4 }}>{m.text}</div>
          </div>
        ))}
        {isTyping && <div style={{ display: "flex" }}><div style={{ background: "#111", borderRadius: "18px 18px 18px 4px", padding: "13px 16px", display: "flex", gap: 5 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#FFD700", animation: `bounce 1.2s ${i * 0.2}s infinite` }} />)}</div></div>}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: "10px 14px", borderTop: "1px solid #111", display: "flex", gap: 10 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()}
          placeholder={isTyping ? `${pName} is typing...` : `Message ${pName}...`} disabled={isTyping}
          style={{ flex: 1, background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 24, padding: "11px 16px", color: "#fff", fontSize: 14, fontFamily: "'DM Sans',sans-serif", outline: "none" }} />
        <div onClick={send} style={{ background: "#FFD700", borderRadius: "50%", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 17, flexShrink: 0 }}>↑</div>
      </div>
    </div>
  );
}

// ── REPORT ────────────────────────────────────────────────────────────────────
function ReportScreen({ partner, onBack, onSubmit }) {
  const [selected, setSelected] = useState([]);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const pName = partner?.name || "this user";
  const issues = [
    { id: "harassment", icon: "😡", label: "Harassment or bullying" },
    { id: "sexual", icon: "🔞", label: "Unwanted sexual content" },
    { id: "hate", icon: "🤬", label: "Hate speech or discrimination" },
    { id: "threats", icon: "⚠️", label: "Threats or violent language" },
    { id: "spam", icon: "🤖", label: "Spam or fake profile" },
    { id: "other", icon: "📋", label: "Other inappropriate behavior" },
  ];
  if (submitted) return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, gap: 24, animation: "fadeUp 0.4s ease" }}>
      <div style={{ fontSize: 56 }}>🛡️</div>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#4ade80", fontSize: 22, fontWeight: 900, letterSpacing: 2 }}>REPORT SUBMITTED</div>
        <div style={{ color: "#555", fontSize: 14, marginTop: 12, lineHeight: 1.7 }}>The Seven team has been notified.<br />We will review the call and monitor this user closely.<br />Thank you for keeping our community safe.</div>
      </div>
      <div style={{ background: "#0d0d0d", border: "1px solid #1a1a1a", borderRadius: 14, padding: "14px 20px", width: "100%", textAlign: "center" }}>
        <div style={{ color: "#FFD700", fontSize: 11, letterSpacing: 3, marginBottom: 6 }}>WHAT HAPPENS NEXT</div>
        <div style={{ color: "#666", fontSize: 12, lineHeight: 1.6 }}>✦ Call flagged for review<br />✦ User placed under observation<br />✦ Action taken within 24 hours</div>
      </div>
    </div>
  );
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "44px 26px 28px", overflowY: "auto", animation: "fadeUp 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
        <div onClick={onBack} style={{ color: "#FFD700", cursor: "pointer", fontSize: 20 }}>←</div>
        <div>
          <div style={{ color: "#fff", fontSize: 20, fontWeight: 800 }}>Report User</div>
          <div style={{ color: "#444", fontSize: 12, marginTop: 3 }}>{pName} · Session just ended</div>
        </div>
      </div>
      <div style={{ background: "#110500", border: "1px solid #ff444433", borderRadius: 14, padding: "14px 18px", marginBottom: 24, display: "flex", gap: 12 }}>
        <div style={{ fontSize: 20 }}>⚠️</div>
        <div style={{ color: "#ff9999", fontSize: 13, lineHeight: 1.5 }}>Reporting is anonymous. False reports may affect your Karma Score.</div>
      </div>
      <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, marginBottom: 14 }}>WHAT HAPPENED?</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        {issues.map(({ id, icon, label }) => {
          const active = selected.includes(id);
          return (
            <div key={id} onClick={() => setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", background: active ? "#1a0505" : "#0d0d0d", border: `1.5px solid ${active ? "#ff4444" : "#1e1e1e"}`, borderRadius: 14, cursor: "pointer", transition: "all 0.2s" }}>
              <div style={{ fontSize: 20 }}>{icon}</div>
              <div style={{ color: active ? "#ff9999" : "#888", fontSize: 14, fontWeight: active ? 600 : 400, flex: 1 }}>{label}</div>
              <div style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${active ? "#ff4444" : "#333"}`, background: active ? "#ff4444" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {active && <div style={{ color: "#fff", fontSize: 12, fontWeight: 900 }}>✓</div>}
              </div>
            </div>
          );
        })}
      </div>
      <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Describe what happened (optional)…"
        style={{ width: "100%", minHeight: 100, padding: "14px 16px", background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 14, color: "#fff", fontSize: 14, fontFamily: "'DM Sans',sans-serif", outline: "none", resize: "vertical", lineHeight: 1.5, marginBottom: 24 }} />
      <Btn onClick={() => { setSubmitted(true); setTimeout(onSubmit, 2800); }} disabled={selected.length === 0} color="#ff4444" textColor="#fff" icon="🚩">SUBMIT REPORT</Btn>
      <div onClick={onBack} style={{ textAlign: "center", color: "#444", fontSize: 12, marginTop: 14, cursor: "pointer" }}>Cancel — go back</div>
    </div>
  );
}

// ── APP ROOT ──────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState(SCREEN.SPLASH);
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [roomInfo, setRoomInfo] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const s = io(BACKEND_URL, { transports: ["websocket", "polling"] });
    s.on("connect", () => {
      console.log("Socket connected:", s.id);
      setSocket(s);
    });
    s.on("reconnect", () => setSocket(s));
    const invite = new URLSearchParams(window.location.search).get("invite");
    if (invite) sessionStorage.setItem("pendingInvite", invite);
    return () => s.disconnect();
  }, []);
  const karmaUser = user ? { ...user, karma: user.karma ?? 72 } : null;

  const handleMatch = useCallback((info) => {
    setRoomInfo(info);
    setScreen(SCREEN.MATCH);
  }, []);

  const afterProfile = (u) => {
    const fullUser = { ...u, karma: 72 };
    setUser(fullUser);
    const invite = sessionStorage.getItem("pendingInvite");
    if (invite && socket) {
      sessionStorage.removeItem("pendingInvite");
      socket.off("match_found");
      socket.emit("claim_invite", { inviteCode: invite, user: fullUser });
      socket.once("match_found", handleMatch);
    }
    setScreen(SCREEN.PREFERENCES);
  };

  const goQueue = (clearRoom = false) => {
    if (clearRoom) setRoomInfo(null);
    setScreen(SCREEN.QUEUE);
  };

  return (
    <div style={{ background: "#000", minHeight: "100vh", display: "flex", justifyContent: "center", fontFamily: "'DM Sans',sans-serif" }}>
      <style>{css}</style>
      <div style={{ width: "100%", maxWidth: 420, minHeight: "100vh", background: "#000", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
        {screen === SCREEN.SPLASH      && <SplashScreen   onDone={() => setScreen(SCREEN.LOGIN)} />}
        {screen === SCREEN.LOGIN       && <LoginScreen    onLogin={e => { setEmail(e); setScreen(SCREEN.PROFILE); }} />}
        {screen === SCREEN.PROFILE     && <ProfileScreen  email={email} existing={user} onDone={afterProfile} onBack={() => setScreen(SCREEN.QUEUE)} />}
        {screen === SCREEN.PREFERENCES && <PreferencesScreen onDone={p => setScreen(SCREEN.QUEUE)} onBack={() => setScreen(SCREEN.PROFILE)} />}
        {screen === SCREEN.QUEUE       && <QueueScreen    user={karmaUser} socket={socket} onMatch={handleMatch} onEditProfile={() => setScreen(SCREEN.PROFILE)} />}
        {screen === SCREEN.MATCH       && <MatchScreen    user={karmaUser} partner={roomInfo?.partner} roomId={roomInfo?.roomId} socket={socket} onAccept={() => setScreen(SCREEN.CALL)} onDecline={() => goQueue(true)} />}
        {screen === SCREEN.CALL        && <CallScreen     user={karmaUser} partner={roomInfo?.partner} roomUrl={roomInfo?.roomUrl} roomId={roomInfo?.roomId} token={roomInfo?.token} socket={socket} onEnd={() => setScreen(SCREEN.TIMESUP)} onReport={() => setScreen(SCREEN.REPORT)} />}
        {screen === SCREEN.TIMESUP     && <TimesUpScreen  user={karmaUser} partner={roomInfo?.partner} onDM={() => setScreen(SCREEN.DM)} onMeetAgain={() => goQueue(false)} onReject={() => goQueue(true)} onReport={() => setScreen(SCREEN.REPORT)} />}
        {screen === SCREEN.DM          && <DMScreen       user={karmaUser} partner={roomInfo?.partner} roomId={roomInfo?.roomId} socket={socket} onBack={() => setScreen(SCREEN.TIMESUP)} />}
        {screen === SCREEN.REPORT      && <ReportScreen   partner={roomInfo?.partner} onBack={() => setScreen(SCREEN.TIMESUP)} onSubmit={() => goQueue(true)} />}
      </div>
    </div>
  );
}
