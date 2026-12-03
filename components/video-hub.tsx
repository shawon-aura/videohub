
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  Search, Menu, Home, Compass, PlaySquare, Clock3, ThumbsUp,
  Plus, Bell, Upload, ChevronDown, Languages, ShieldCheck,
  Heart, X, Video, Sparkles, LogOut, UserCircle
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type VideoItem = {
  id: number;
  title: string;
  creator: string;
  views: string;
  age: string;
  duration: string;
  category: string;
  image: string;
  avatar: string;
};

const videos: VideoItem[] = [
  { id: 1, title: "শূন্য থেকে ওয়েব ডেভেলপমেন্ট শেখা — সম্পূর্ণ গাইড", creator: "Code বাংলা", views: "২৪ হাজার", age: "২ দিন আগে", duration: "18:42", category: "শিক্ষা", image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=900&q=85", avatar: "C" },
  { id: 2, title: "পাহাড়ি পথে একদিন: প্রকৃতির অসাধারণ সৌন্দর্য", creator: "Travel Diary", views: "১২ হাজার", age: "১ দিন আগে", duration: "12:08", category: "ভ্রমণ", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900&q=85", avatar: "T" },
  { id: 3, title: "ঘরে বসে সহজ রান্না: ২০ মিনিটে সুস্বাদু খাবার", creator: "Kitchen Notes", views: "৮.৫ হাজার", age: "৩ দিন আগে", duration: "09:31", category: "রান্না", image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=900&q=85", avatar: "K" },
  { id: 4, title: "প্রতিদিনের ব্যায়াম: নতুনদের জন্য ১৫ মিনিট", creator: "Active Life", views: "৩১ হাজার", age: "৫ দিন আগে", duration: "15:00", category: "স্বাস্থ্য", image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&q=85", avatar: "A" },
  { id: 5, title: "মোবাইল ফটোগ্রাফির ৭টি কার্যকর কৌশল", creator: "Frame Lab", views: "৬.২ হাজার", age: "৬ দিন আগে", duration: "11:26", category: "টেক", image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900&q=85", avatar: "F" },
  { id: 6, title: "শান্ত বিকেলের অ্যাকুস্টিক সেশন", creator: "Open Sessions", views: "৪.১ হাজার", age: "১ সপ্তাহ আগে", duration: "22:14", category: "সংগীত", image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900&q=85", avatar: "O" },
  { id: 7, title: "ছোট ব্যবসার জন্য ডিজিটাল মার্কেটিং", creator: "Grow Smart", views: "১৯ হাজার", age: "৪ দিন আগে", duration: "16:52", category: "ব্যবসা", image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=900&q=85", avatar: "G" },
  { id: 8, title: "রঙিন শহরের পথে: স্ট্রিট ফটোগ্রাফি", creator: "City Lens", views: "৯.৮ হাজার", age: "২ সপ্তাহ আগে", duration: "08:47", category: "ভ্রমণ", image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=900&q=85", avatar: "C" },
];

const categories = ["সব", "শিক্ষা", "টেক", "ভ্রমণ", "রান্না", "স্বাস্থ্য", "সংগীত", "ব্যবসা"];

export function VideoHub() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const [active, setActive] = useState("সব");
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<"bn" | "en">("bn");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [liked, setLiked] = useState<number[]>([]);
  const [view, setView] = useState<"home" | "explore" | "history" | "liked">("home");

  // Supabase Authentication Session
  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Session error:", error.message);
        return;
      }

      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setProfileOpen(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message);
      return;
    }

    setProfileOpen(false);
    setNotice(
      language === "bn"
        ? "আপনি সফলভাবে Logout করেছেন।"
        : "You have successfully logged out."
    );
  }

  function openAuthentication() {
    router.push("/auth");
  }

  const filtered = useMemo(
    () =>
      videos.filter(
        (v) =>
          (active === "সব" || v.category === active) &&
          `${v.title} ${v.creator} ${v.category}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (view !== "liked" || liked.includes(v.id))
      ),
    [active, query, view, liked]
  );

  const en = language === "en";
  const label = (bn: string, english: string) => (en ? english : bn);

  function likeVideo(id: number) {
    setLiked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-area">
          <button
            className="icon-button mobile-menu"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu />
          </button>

          <a className="brand" href="/">
            <span className="brand-mark">
              <PlaySquare size={22} fill="white" />
            </span>
            <span>
              Video<span className="brand-accent">Hub</span>
            </span>
          </a>

          <span className="region-tag">BD</span>
        </div>

        <div className="search-wrap">
          <div className="search-box">
            <Search size={19} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={label(
                "ভিডিও, চ্যানেল বা বিষয় খুঁজুন",
                "Search videos, channels or topics"
              )}
            />
            <button aria-label="Search">
              <Search size={18} />
            </button>
          </div>
        </div>

        <div className="top-actions">
          <button
            className="language-button"
            onClick={() => setLanguage(en ? "bn" : "en")}
          >
            <Languages size={17} />
            {en ? "EN" : "বাংলা"}
            <ChevronDown size={14} />
          </button>

          <button className="icon-button notification" aria-label="Notifications">
            <Bell />
          </button>

          <button
            className="upload-button"
            onClick={() => {
              if (!user) {
                openAuthentication();
                return;
              }
              setUploadOpen(true);
            }}
          >
            <Plus size={18} />
            <span>{label("আপলোড", "Upload")}</span>
          </button>

          <div style={{ position: "relative" }}>
            <button
              className="avatar-user"
              aria-label={user ? "Open profile menu" : "Login"}
              title={user?.email || "Login"}
              onClick={() => {
                if (!user) {
                  openAuthentication();
                } else {
                  setProfileOpen(!profileOpen);
                }
              }}
            >
              {user ? initials : "SA"}
            </button>

            {profileOpen && user && (
              <div
                style={{
                  position: "absolute",
                  top: "48px",
                  right: 0,
                  zIndex: 100,
                  width: "260px",
                  padding: "16px",
                  borderRadius: "12px",
                  background: "#171923",
                  color: "white",
                  border: "1px solid #353849",
                  boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "14px",
                  }}
                >
                  <UserCircle size={32} />
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: "block" }}>{displayName}</strong>
                    <span
                      style={{
                        display: "block",
                        fontSize: "12px",
                        color: "#b8bdca",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {user.email}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => router.push("/profile")}
                  style={{
                    display: "flex",
                    width: "100%",
                    gap: "10px",
                    alignItems: "center",
                    padding: "10px",
                    borderRadius: "8px",
                    color: "white",
                    background: "#252a3a",
                    marginBottom: "8px",
                  }}
                >
                  <UserCircle size={17} />
                  {label("আমার প্রোফাইল", "My Profile")}
                </button>

                <button
                  onClick={handleLogout}
                  style={{
                    display: "flex",
                    width: "100%",
                    gap: "10px",
                    alignItems: "center",
                    padding: "10px",
                    borderRadius: "8px",
                    color: "#ff8c8c",
                    background: "#252a3a",
                  }}
                >
                  <LogOut size={17} />
                  {label("Logout", "Log out")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="page-layout">
        <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
          <nav className="nav-group">
            <button
              className={`nav-item ${view === "home" ? "selected" : ""}`}
              onClick={() => {
                setView("home");
                setSidebarOpen(false);
              }}
            >
              <Home />
              {label("হোম", "Home")}
            </button>

            <button
              className={`nav-item ${view === "explore" ? "selected" : ""}`}
              onClick={() => {
                setView("explore");
                setSidebarOpen(false);
              }}
            >
              <Compass />
              {label("এক্সপ্লোর", "Explore")}
            </button>

            <button
              className={`nav-item ${view === "history" ? "selected" : ""}`}
              onClick={() => {
                setView("history");
                setSidebarOpen(false);
              }}
            >
              <Clock3 />
              {label("ইতিহাস", "History")}
            </button>

            <button
              className={`nav-item ${view === "liked" ? "selected" : ""}`}
              onClick={() => {
                setView("liked");
                setSidebarOpen(false);
              }}
            >
              <ThumbsUp />
              {label("পছন্দের ভিডিও", "Liked videos")}
            </button>
          </nav>

          <div className="sidebar-divider" />

          <div className="side-heading">
            {label("আপনার জন্য", "Discover")}
          </div>

          {categories.slice(1).map((cat, i) => (
            <button
              key={cat}
              className="nav-item category-link"
              onClick={() => {
                setActive(cat);
                setView("home");
                setSidebarOpen(false);
              }}
            >
              <span className="category-dot">
                {["শি", "ট", "ভ্র", "রা", "স", "স", "ব"][i]}
              </span>
              {en
                ? [
                    "Education",
                    "Tech",
                    "Travel",
                    "Cooking",
                    "Health",
                    "Music",
                    "Business",
                  ][i]
                : cat}
            </button>
          ))}

          <div className="sidebar-divider" />

          <div className="side-note">
            <ShieldCheck size={17} />
            <p>
              {label(
                "নিরাপদ ও আইনসম্মত কনটেন্ট শেয়ার করুন।",
                "Share safe and lawful content."
              )}
            </p>
          </div>

          <div className="sidebar-bottom">
            © 2025 VideoHub
            <br />
            About · Privacy · Terms
          </div>
        </aside>

        <section className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} />{" "}
                {label("আপনার ভিডিও জগৎ", "YOUR VIDEO SPACE")}
              </div>

              <h1>
                {view === "liked"
                  ? label("পছন্দের ভিডিও", "Liked videos")
                  : view === "history"
                    ? label("দেখার ইতিহাস", "Watch history")
                    : view === "explore"
                      ? label("এক্সপ্লোর করুন", "Explore")
                      : label("দেখুন, শিখুন, শেয়ার করুন", "Watch. Learn. Share.")}
              </h1>

              <p>
                {user
                  ? label(
                      `স্বাগতম, ${displayName}! VideoHub-এ ফিরে আসার জন্য ধন্যবাদ।`,
                      `Welcome, ${displayName}!`
                    )
                  : label(
                      "বিভিন্ন বিষয়ের ভিডিও আবিষ্কার করুন এবং আপনার পছন্দের কনটেন্ট শেয়ার করুন।",
                      "Discover videos across topics and share content you love."
                    )}
              </p>
            </div>

            <button
              className="outline-button"
              onClick={() => {
                if (!user) {
                  openAuthentication();
                } else {
                  setUploadOpen(true);
                }
              }}
            >
              <Upload size={17} />
              {label("ভিডিও পোস্ট করুন", "Post a video")}
            </button>
          </div>

          <div className="hero-banner">
            <div className="hero-copy">
              <span className="hero-pill">
                <Sparkles size={13} /> VIDEOHUB COMMUNITY
              </span>

              <h2>
                {label(
                  "নতুন কিছু শিখুন<br/>প্রতিদিন।",
                  "Discover something<br/>new every day."
                )}
              </h2>

              <p>
                {label(
                  "শিক্ষা, ভ্রমণ, প্রযুক্তি, রান্না এবং আরও অনেক কিছু।",
                  "Learning, travel, technology, food and more."
                )}
              </p>

              <button onClick={() => setActive("শিক্ষা")}>
                {label("ভিডিও দেখুন", "Explore videos")} <span>→</span>
              </button>
            </div>

            <div className="hero-art">
              <div className="hero-orbit orbit-one" />
              <div className="hero-orbit orbit-two" />
              <div className="hero-play">
                <PlaySquare size={58} fill="white" strokeWidth={1.2} />
              </div>
              <span className="float-chip chip-one">✦ Learn</span>
              <span className="float-chip chip-two">▶ Discover</span>
              <span className="float-chip chip-three">VideoHub</span>
            </div>
          </div>

          <div className="section-head">
            <div>
              <h2>{label("ভিডিও আবিষ্কার করুন", "Discover videos")}</h2>
              <p>
                {label(
                  "কমিউনিটির সাম্প্রতিক আপলোড",
                  "Fresh uploads from the community"
                )}
              </p>
            </div>

            <button
              className="text-button"
              onClick={() => {
                setActive("সব");
                setQuery("");
              }}
            >
              {label("সব দেখুন", "View all")} <span>→</span>
            </button>
          </div>

          <div className="chips">
            {categories.map((c) => (
              <button
                key={c}
                className={`chip ${active === c ? "active" : ""}`}
                onClick={() => setActive(c)}
              >
                {en && c !== "সব"
                  ? (
                      {
                        শিক্ষা: "Education",
                        টেক: "Tech",
                        ভ্রমণ: "Travel",
                        রান্না: "Cooking",
                        স্বাস্থ্য: "Health",
                        সংগীত: "Music",
                        ব্যবসা: "Business",
                      } as Record<string, string>
                    )[c]
                  : c === "সব"
                    ? label("সব", "All")
                    : c}
              </button>
            ))}
          </div>

          {filtered.length ? (
            <div className="video-grid">
              {filtered.map((v) => (
                <article className="video-card" key={v.id}>
                  <div
                    className="thumbnail"
                    style={{ backgroundImage: `url(${v.image})` }}
                  >
                    <span className="duration">{v.duration}</span>
                    <button
                      className="quick-play"
                      aria-label="Play video"
                      onClick={() =>
                        setNotice(
                          label(
                            "ডেমো: ভিডিও প্লেয়ার পরবর্তী ধাপে যুক্ত হবে।",
                            "Demo: video player will be connected in the next phase."
                          )
                        )
                      }
                    >
                      <PlaySquare size={25} />
                    </button>
                  </div>

                  <div className="video-info">
                    <div className="creator-avatar">{v.avatar}</div>
                    <div className="video-meta">
                      <h3>{v.title}</h3>
                      <p>{v.creator}</p>
                      <span>
                        {v.views} {label("ভিউ", "views")} · {v.age}
                      </span>
                    </div>

                    <button
                      className={`more-button ${
                        liked.includes(v.id) ? "is-liked" : ""
                      }`}
                      aria-label="Like video"
                      onClick={() => likeVideo(v.id)}
                    >
                      <Heart
                        size={18}
                        fill={liked.includes(v.id) ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Video size={34} />
              <h3>{label("কোনো ভিডিও পাওয়া যায়নি", "No videos found")}</h3>
              <p>
                {label(
                  "অন্য ক্যাটাগরি বা শব্দ দিয়ে খুঁজুন।",
                  "Try another category or search term."
                )}
              </p>
            </div>
          )}

          <div className="community-banner">
            <div>
              <span className="community-kicker">
                {label(
                  "আপনার কনটেন্ট, আপনার কমিউনিটি",
                  "YOUR CONTENT, YOUR COMMUNITY"
                )}
              </span>
              <h2>{label("আপনার গল্প শেয়ার করুন", "Share your story")}</h2>
              <p>
                {label(
                  "ভিডিও আপলোড করে VideoHub কমিউনিটির অংশ হোন।",
                  "Upload a video and become part of VideoHub."
                )}
              </p>
            </div>

            <button
              onClick={() => {
                if (!user) {
                  openAuthentication();
                } else {
                  setUploadOpen(true);
                }
              }}
            >
              <Plus size={18} />
              {label("শুরু করুন", "Get started")}
            </button>
          </div>

          <footer>
            <span>© 2025 VideoHub</span>
            <span>বাংলা · English</span>
            <span>Community Guidelines · Privacy · Terms</span>
          </footer>
        </section>
      </div>

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {uploadOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setUploadOpen(false)}
        >
          <div
            className="upload-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">VIDEOHUB CREATOR</span>
                <h2>{label("ভিডিও আপলোড", "Upload a video")}</h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setUploadOpen(false)}
              >
                <X />
              </button>
            </div>

            <div className="upload-drop">
              <Upload size={28} />
              <strong>
                {label("ভিডিও ফাইল নির্বাচন করুন", "Choose a video file")}
              </strong>
              <span>MP4, WebM · Demo UI</span>
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={() =>
                  setNotice(
                    label(
                      "ডেমো সংস্করণে আপলোড সংরক্ষিত হয় না। Backend সংযোগ করতে হবে।",
                      "Demo only: uploads are not saved until backend is connected."
                    )
                  )
                }
              />
            </div>

            <label className="field-label">
              {label("ভিডিওর শিরোনাম", "Video title")}
              <input
                placeholder={label("ভিডিওর নাম লিখুন", "Enter video title")}
              />
            </label>

            <label className="field-label">
              {label("ক্যাটাগরি", "Category")}
              <select>
                <option>শিক্ষা / Education</option>
                <option>Technology</option>
                <option>Travel</option>
                <option>Cooking</option>
                <option>Other</option>
              </select>
            </label>

            <div className="policy-hint">
              <ShieldCheck size={16} />
              {label(
                "শুধু নিজের বা ব্যবহারের অধিকার আছে এমন আইনসম্মত ভিডিও জমা দিন। প্রকাশের আগে পর্যালোচনা করা হবে।",
                "Upload only lawful videos you own or have rights to. Content is reviewed before publishing."
              )}
            </div>

            <button
              className="primary-wide"
              onClick={() => {
                setUploadOpen(false);
                setNotice(
                  label(
                    "এটি UI ডেমো। বাস্তব আপলোডের জন্য Supabase Storage যুক্ত করতে হবে।",
                    "UI demo only. Connect Supabase Storage for real uploads."
                  )
                );
              }}
            >
              {label("রিভিউর জন্য জমা দিন", "Submit for review")}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
