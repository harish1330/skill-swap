import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [backendOk, setBackendOk] = useState(false);
  const [backendMessage, setBackendMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [user, setUser] = useState(null);
  const [view, setView] = useState("home"); // 'home' | 'dashboard' | 'browse' | 'profile' | 'user-detail'
  const [selectedUser, setSelectedUser] = useState(null); // user profile being viewed (for Request Exchange)

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const res = await fetch(`${API}/`);
        if (!res.ok) throw new Error("Backend not reachable");
        const data = await res.json();
        setBackendOk(true);
        setBackendMessage(data.message || "Connected");
      } catch (e) {
        console.error(e);
        setBackendOk(false);
        setBackendMessage("Could not reach backend");
      }
    };

    const fetchMe = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetch(`${API}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) throw new Error("Not authenticated");
        const data = await res.json();
        setUser(data);
      setView("dashboard");
      } catch (e) {
        console.error(e);
        setUser(null);
      }
    };

    checkBackend();
    fetchMe();
  }, []);

  const handleLogin = async (email, password) => {
    setAuthError("");
    try {
      const body = new URLSearchParams();
      body.append("username", email);
      body.append("password", password);

      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Login failed");
      }

      const data = await res.json();
      localStorage.setItem("token", data.access_token);

      const meRes = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      const me = await meRes.json();
      setUser(me);
      setShowLogin(false);
      setView("dashboard");
    } catch (e) {
      console.error(e);
      setAuthError(e.message || "Login failed");
    }
  };

  const handleSignup = async (payload) => {
    setAuthError("");
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Sign up failed");
      }

      await handleLogin(payload.email, payload.password);
      setShowSignup(false);
    } catch (e) {
      console.error(e);
      setAuthError(e.message || "Sign up failed");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setView("home");
  };

  return (
    <div className="App">
      <header className="nav">
        <div className="nav-left">
          <div className="brand-mark" />
          <div className="brand-name">SkillSwap</div>
        </div>
        <div className="nav-right">
          {user ? (
            <>
              <button
                className="nav-button"
                onClick={() => setView("dashboard")}
              >
                Dashboard
              </button>
              <button
                className="nav-button"
                onClick={() => setView("browse")}
              >
                <span className="nav-icon">&#x1F50D;</span> Browse
              </button>
              <button
                className="nav-button"
                onClick={() => setView("profile")}
              >
                <span className="nav-icon">&#x1F464;</span> Profile
              </button>
              <button className="nav-button" onClick={handleLogout}>
                <span className="nav-icon">&#x2192;</span> Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="nav-button"
                onClick={() => {
                  setAuthError("");
                  setShowLogin(true);
                  setShowSignup(false);
                }}
              >
                Login
              </button>
              <button
                className="nav-button primary"
                onClick={() => {
                  setAuthError("");
                  setShowSignup(true);
                  setShowLogin(false);
                }}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </header>

      {view === "home" && (
        <>
          <main className="hero">
            <section>
              <h1 className="hero-heading">Exchange Skills, Grow Together</h1>
              <p className="hero-subtitle">
                Connect with people who have the skills you want to learn, and
                share what you know. No money needed—just time and knowledge.
              </p>
              <div className="hero-actions">
                <button
                  className="hero-button primary"
                  onClick={() => {
                    if (user) {
                      setView("dashboard");
                      return;
                    }
                    setAuthError("");
                    setShowSignup(true);
                    setShowLogin(false);
                  }}
                >
                  Get Started
                </button>
                <button className="hero-button secondary">Learn More</button>
              </div>
              <div className="hero-stats">
                <div className="stat-item">
                  <div className="stat-label">Active Users</div>
                  <div className="stat-value">1,000+</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">Skills Exchanged</div>
                  <div className="stat-value">5,000+</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">Success Rate</div>
                  <div className="stat-value">95%</div>
                </div>
              </div>
              <div className="connection-status">
                <span className={backendOk ? "ok" : "error"}>
                  {backendOk
                    ? `Backend connected: "${backendMessage}"`
                    : "Backend not reachable. Check FastAPI server."}
                </span>
              </div>
            </section>

            <section className="hero-visual">
              <div className="hero-gradient" />
              <div className="hero-card">
                <div className="hero-card-tag">
                  <span>Live Match</span>
                </div>
                <div className="hero-card-main">
                  <div className="hero-card-text">
                    <h3>Harish ↔ Alex</h3>
                    <p>HTML &amp; Design for Python &amp; Video Editing</p>
                  </div>
                  <div className="hero-avatar-group">
                    <div
                      className="hero-avatar"
                      style={{
                        backgroundImage:
                          "url('https://images.unsplash.com/photo-1525134479668-1bee5c7c6845?auto=format&fit=crop&w=200&q=80')",
                      }}
                    />
                    <div
                      className="hero-avatar"
                      style={{
                        backgroundImage:
                          "url('https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=200&q=80')",
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="stat-label">Next Session</div>
                  <div className="stat-value">Tonight · 7:00 PM IST</div>
                </div>
              </div>
            </section>
          </main>

          <section className="section section-stats-row">
            <div className="stats-row">
              <div className="stat-item">
                <div className="stat-value">1,000+</div>
                <div className="stat-label">Active Users</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">5,000+</div>
                <div className="stat-label">Skills Exchanged</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">95%</div>
                <div className="stat-label">Success Rate</div>
              </div>
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">Popular Skill Categories</h2>
            <div className="categories-grid">
              <div className="category-card">
                <span className="category-icon">{"<>"}</span>
                <div className="category-name">Coding</div>
              </div>
              <div className="category-card">
                <span className="category-icon">🎨</span>
                <div className="category-name">Design</div>
              </div>
              <div className="category-card">
                <span className="category-icon">🎵</span>
                <div className="category-name">Music</div>
              </div>
              <div className="category-card">
                <span className="category-icon">📚</span>
                <div className="category-name">Languages</div>
              </div>
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">How SkillSwap Works</h2>
            <div className="steps-grid">
              <div className="step-card">
                <div className="step-number">1</div>
                <h3>Find a Match</h3>
                <p>
                  Browse skills or get matched with users who want what you offer
                  and offer what you want.
                </p>
              </div>
              <div className="step-card">
                <div className="step-number">2</div>
                <h3>Connect &amp; Schedule</h3>
                <p>
                  Send a request, chat with your match, and schedule your skill
                  exchange session.
                </p>
              </div>
              <div className="step-card">
                <div className="step-number">3</div>
                <h3>Learn &amp; Grow</h3>
                <p>
                  Exchange knowledge, complete the session, and leave reviews to
                  build your reputation.
                </p>
              </div>
            </div>
          </section>

          <section className="section cta-section">
            <h2 className="section-title">Ready to Start Exchanging?</h2>
            <p className="section-subtitle">
              Join thousands of learners and teachers exchanging skills every day.
            </p>
            <button
              className="cta-button"
              onClick={() => {
                if (user) {
                  setView("dashboard");
                  return;
                }
                setAuthError("");
                setShowSignup(true);
                setShowLogin(false);
              }}
            >
              Get Started Free →
            </button>
          </section>
        </>
      )}

      {view === "dashboard" && user && (
        <DashboardView user={user} onNavigateToBrowse={() => setView("browse")} />
      )}

      {view === "browse" && user && (
        <BrowseSkillsView
          user={user}
          onSelectUser={(u) => {
            setSelectedUser(u);
            setView("user-detail");
          }}
          onNavigateToDashboard={() => setView("dashboard")}
        />
      )}

      {view === "user-detail" && user && selectedUser && (
        <UserDetailView
          user={user}
          profileUser={selectedUser}
          onBack={() => {
            setSelectedUser(null);
            setView("browse");
          }}
          onRequestSent={() => {
            setSelectedUser(null);
            setView("dashboard");
          }}
        />
      )}

      {view === "profile" && user && (
        <ProfileView user={user} onUserUpdate={setUser} />
      )}

      {showLogin && (
        <AuthModal
          mode="login"
          onClose={() => setShowLogin(false)}
          onLogin={handleLogin}
          error={authError}
          onSwitchMode={() => {
            setShowLogin(false);
            setShowSignup(true);
            setAuthError("");
          }}
        />
      )}

      {showSignup && (
        <SignupModal
          onClose={() => setShowSignup(false)}
          onSignup={handleSignup}
          error={authError}
          onSwitchMode={() => {
            setShowSignup(false);
            setShowLogin(true);
            setAuthError("");
          }}
        />
      )}
    </div>
  );
}

function DashboardView({ user, onNavigateToBrowse }) {
  const [swaps, setSwaps] = useState([]);
  const token = localStorage.getItem("token");

  const loadSwaps = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/swaps`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSwaps(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadSwaps();
  }, [token]);

  const updateSwapStatus = async (swapId, status) => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/swaps/${swapId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) loadSwaps();
    } catch (e) {
      console.error(e);
    }
  };

  const pendingCount = swaps.filter((s) => s.status === "pending").length;
  const activeCount = swaps.filter((s) => s.status === "accepted").length;
  const pendingForMe = swaps.filter((s) => s.status === "pending" && s.receiver_id === user.id);

  return (
    <div className="dashboard-simple">
      <h1 className="dashboard-title">Welcome, {user.name || user.email}!</h1>
      <p className="dashboard-subtitle">
        Manage your skill exchanges and grow your network.
      </p>

      <div className="dashboard-stats">
        <div className="stat-card">
          <span className="stat-icon">&#x23F0;</span>
          <div className="stat-value">{pendingCount}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">&#x2197;</span>
          <div className="stat-value">{activeCount}</div>
          <div className="stat-label">Active Exchanges</div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">&#x2713;</span>
          <div className="stat-value">{swaps.length}</div>
          <div className="stat-label">Total Exchanges</div>
        </div>
      </div>

      {pendingForMe.length > 0 && (
        <section className="dashboard-pending-section">
          <h2 className="panel-title">Requests for you</h2>
          <p className="section-desc">Accept or deny skill exchange requests.</p>
          <div className="matches-list">
            {pendingForMe.map((s) => (
              <div key={s.id} className="swap-card">
                <div>
                  <div className="swap-text">
                    Offer: {s.skill_offered} · Request: {s.skill_requested}
                  </div>
                  {s.message && <div className="swap-message">{s.message}</div>}
                  <div className="swap-status">From another user — Pending</div>
                </div>
                <div className="swap-actions">
                  <button
                    type="button"
                    className="hero-button primary small"
                    onClick={() => updateSwapStatus(s.id, "accepted")}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="hero-button secondary small"
                    onClick={() => updateSwapStatus(s.id, "rejected")}
                  >
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="dashboard-active-section">
        <h2 className="panel-title">Active Exchanges</h2>
        {activeCount === 0 ? (
          <div className="active-empty">
            <div className="active-empty-icon">&#x1F4AC;</div>
            <p className="active-empty-title">No active exchanges yet</p>
            <p className="active-empty-sub">Start browsing to find your first skill exchange!</p>
            <button
              type="button"
              className="browse-skills-btn"
              onClick={onNavigateToBrowse}
            >
              <span className="browse-btn-icon">&#x1F50D;</span> Browse Skills
            </button>
          </div>
        ) : (
          <div className="matches-list">
            {swaps.filter((s) => s.status === "accepted").map((s) => (
              <div key={s.id} className="swap-card">
                <div>
                  <div className="swap-text">
                    {s.skill_offered} ↔ {s.skill_requested}
                  </div>
                  <div className="swap-status">Active</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function BrowseSkillsView({ user, onSelectUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchSkill, setSearchSkill] = useState("");
  const token = localStorage.getItem("token");

  const loadUsers = async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (searchSkill.trim()) {
        const params = new URLSearchParams({ offer: searchSkill.trim() });
        const res = await fetch(`${API}/users/search?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        } else {
          const r2 = await fetch(`${API}/users/browse`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const d = await r2.json();
          setUsers(searchSkill.trim() ? (d || []).filter((u) => 
            (u.skills_offer || []).some((s) => s.toLowerCase().includes(searchSkill.toLowerCase())) ||
            (u.skills_wanted || []).some((s) => s.toLowerCase().includes(searchSkill.toLowerCase()))
          ) : d || []);
        }
      } else {
        const res = await fetch(`${API}/users/browse`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        } else {
          setUsers([]);
        }
      }
    } catch (e) {
      console.error(e);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [token]);

  const displayUsers = loading ? [] : users;

  return (
    <div className="browse-page">
      <h1 className="browse-title">Browse Skills</h1>
      <p className="browse-subtitle">Find the perfect skill exchange partner</p>

      <form className="browse-filters" onSubmit={(e) => { e.preventDefault(); loadUsers(); }}>
        <div className="filter-group">
          <span className="filter-icon" aria-hidden>&#x1F50D;</span>
          <input
            type="text"
            className="field-input filter-input"
            placeholder="e.g., JavaScript"
            value={searchSkill}
            onChange={(e) => setSearchSkill(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <span className="filter-icon" aria-hidden>&#x2699;</span>
          <select className="field-input filter-input filter-select" aria-label="Category">
            <option>All Categories</option>
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-icon" aria-hidden>&#x1F4CD;</span>
          <input
            type="text"
            className="field-input filter-input"
            placeholder="City, Country"
            aria-label="Location"
          />
        </div>
        <button type="submit" className="hero-button primary browse-search-btn">Search</button>
      </form>

      <div className="browse-grid">
        {loading && <p className="empty-text browse-loading">Loading...</p>}
        {!loading && displayUsers.length === 0 && (
          <p className="empty-text">No users found. Try a different search.</p>
        )}
        {!loading && displayUsers.map((u, index) => (
          <div
            key={u.id}
            className="browse-card browse-card-clickable"
            style={{ animationDelay: `${index * 0.06}s` }}
            onClick={() => onSelectUser && onSelectUser(u)}
            onKeyDown={(e) => e.key === "Enter" && onSelectUser && onSelectUser(u)}
            role="button"
            tabIndex={0}
          >
            <div className="browse-card-avatar">
              {(u.name || u.email || "?").charAt(0).toUpperCase()}
            </div>
            <div className="browse-card-name">{u.name || u.email}</div>
            <div className="browse-card-location">
              <span className="location-pin">&#x1F4CD;</span> {u.location || (u.bio ? String(u.bio).slice(0, 30) : "—")}
            </div>
            <div className="browse-card-rating">
              <span className="star">★</span> {(u.rating ?? 0).toFixed(1)} ({(u.rating_count ?? 0)} exchanges)
            </div>
            <div className="browse-card-desc">{u.bio || "No bio yet"}</div>
            <div className="browse-card-offers">
              <span className="card-label">Offers</span>
              <div className="skill-pills offers">
                {(u.skills_offer || []).length ? (u.skills_offer || []).map((s) => (
                  <span key={s} className="pill pill-offer">{s}</span>
                )) : <span className="pill pill-offer">—</span>}
              </div>
            </div>
            <div className="browse-card-wants">
              <span className="card-label">Wants</span>
              <div className="skill-pills wants">
                {(u.skills_wanted || []).length ? (u.skills_wanted || []).map((s) => (
                  <span key={s} className="pill pill-want">{s}</span>
                )) : <span className="pill pill-want">—</span>}
              </div>
            </div>
            <span className="browse-card-action">View profile →</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function UserDetailView({ user, profileUser, onBack, onRequestSent }) {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const token = localStorage.getItem("token");

  const myOffers = user.skills_offer || [];
  const theirOffers = profileUser.skills_offer || [];
  const reviews = profileUser.is_bot
    ? [
        {
          id: "r1",
          stars: 5,
          text: `Excellent teacher! ${profileUser.name || "This user"} explained concepts very clearly.`,
          date: "17/02/2026",
        },
      ]
    : [];

  return (
    <div className="user-detail-page">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back to Browse
      </button>
      <div className="user-detail-card">
        <div className="user-detail-top">
          <div className="user-detail-main">
            <div className="user-detail-avatar">
              {(profileUser.name || profileUser.email || "?").charAt(0).toUpperCase()}
            </div>
            <div className="user-detail-info">
              <h1 className="user-detail-name">{profileUser.name || profileUser.email}</h1>
              <div className="user-detail-meta-row">
                <span className="meta-location">&#128205; {profileUser.location || "—"}</span>
                <span className="meta-rating">★ {(profileUser.rating ?? 0).toFixed(1)} • {(profileUser.rating_count ?? 0)} exchanges</span>
              </div>
              <p className="user-detail-bio">{profileUser.bio || "No bio yet"}</p>
            </div>
          </div>
          <button
            type="button"
            className="request-pill-btn"
            onClick={() => setShowRequestModal(true)}
          >
            <span className="btn-icon">&#9993;</span> Request Exchange
          </button>
        </div>

        <div className="user-detail-panels">
          <div className="user-panel">
            <h3 className="user-panel-title">Skills Offered</h3>
            <div className="skill-pills offers">
              {(theirOffers.length ? theirOffers : ["—"]).map((s) => (
                <span key={s} className="pill pill-offer">{s}</span>
              ))}
            </div>
          </div>
          <div className="user-panel">
            <h3 className="user-panel-title">Skills Wanted</h3>
            <div className="skill-pills wants">
              {((profileUser.skills_wanted || []).length ? profileUser.skills_wanted : ["—"]).map((s) => (
                <span key={s} className="pill pill-want">{s}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="user-panel user-reviews">
          <h3 className="user-panel-title">Reviews</h3>
          {reviews.length === 0 ? (
            <p className="profile-empty">No reviews yet</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="review-item">
                <div className="review-stars">
                  {"★".repeat(r.stars)}{"☆".repeat(Math.max(0, 5 - r.stars))}
                </div>
                <div className="review-text">{r.text}</div>
                <div className="review-date">{r.date}</div>
              </div>
            ))
          )}
        </div>
      </div>
      {showRequestModal && (
        <RequestExchangeModal
          currentUser={user}
          profileUser={profileUser}
          onClose={() => setShowRequestModal(false)}
          onSent={() => {
            setShowRequestModal(false);
            onRequestSent();
          }}
        />
      )}
    </div>
  );
}

function RequestExchangeModal({ currentUser, profileUser, onClose, onSent }) {
  const myOffers = currentUser.skills_offer || [];
  const theirOffers = profileUser.skills_offer || [];
  const [skillOffered, setSkillOffered] = useState(myOffers[0] || "");
  const [skillRequested, setSkillRequested] = useState(theirOffers[0] || "");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const token = localStorage.getItem("token");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!skillOffered.trim()) {
      setError("Please select a skill you will teach.");
      return;
    }
    if (!skillRequested.trim()) {
      setError("Please select a skill you want to learn.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/swaps`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receiver_id: profileUser.id,
          skill_offered: skillOffered.trim(),
          skill_requested: skillRequested.trim(),
          message: message.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to send request");
      }
      onSent();
    } catch (e) {
      console.error(e);
      setError(e.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  const name = profileUser.name || profileUser.email || "this user";
  const canSend = myOffers.length > 0 && theirOffers.length > 0;
  const isBot = Boolean(profileUser.is_bot);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal request-exchange-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Request Exchange with {name}</h2>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        {isBot && (
          <p className="modal-hint modal-demo-hint">This is an AI bot account. It will auto-accept your request and reply in chat.</p>
        )}
        {!canSend && !isBot && (
          <p className="modal-hint">
            {myOffers.length === 0
              ? "Add skills you can teach in your profile first."
              : "This user hasn't listed skills they offer yet."}
          </p>
        )}
        {error && <div className="modal-error">{error}</div>}
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label">I will teach</label>
            <select
              className="field-input field-select"
              value={skillOffered}
              onChange={(e) => setSkillOffered(e.target.value)}
              required
            >
              <option value="">Select a skill</option>
              {myOffers.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">I want to learn</label>
            <select
              className="field-input field-select"
              value={skillRequested}
              onChange={(e) => setSkillRequested(e.target.value)}
              required
            >
              <option value="">Select a skill</option>
              {theirOffers.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Message</label>
            <textarea
              className="field-textarea"
              placeholder="Tell them why you'd like to exchange skills..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
            />
          </div>
          <button type="submit" className="hero-button primary full-width" disabled={loading || !canSend}>
            {loading ? "Sending..." : "Send Request"}
          </button>
        </form>
      </div>
    </div>
  );
}

function ProfileView({ user, onUserUpdate }) {
  const [showEdit, setShowEdit] = useState(false);
  const [editFocus, setEditFocus] = useState("bio"); // 'bio' | 'offer' | 'want' | 'location'

  const offered = user.skills_offer || [];
  const wanted = user.skills_wanted || [];

  return (
    <div className="profile-page">
      <div className="profile-hero-card">
        <div className="profile-hero-left">
          <div className="profile-avatar-lg">
            {(user.name || user.email || "?").charAt(0).toUpperCase()}
          </div>
          <div className="profile-hero-text">
            <h1 className="profile-name-lg">{user.name || user.email}</h1>
            <div className="profile-location">{user.location || "—"}</div>
            <div className="profile-bio-text">{user.bio || "No bio yet"}</div>
          </div>
        </div>
        <button
          type="button"
          className="hero-button secondary profile-edit-btn"
          onClick={() => {
            setEditFocus("bio");
            setShowEdit(true);
          }}
        >
          <span className="nav-icon">&#9998;</span> Edit Profile
        </button>
      </div>

      <div className="profile-stats-row">
        <div className="profile-stat">
          <div className="profile-stat-value">{user.rating_count || 0}</div>
          <div className="profile-stat-label">Exchanges</div>
        </div>
        <div className="profile-stat">
          <div className="profile-stat-value">{offered.length}</div>
          <div className="profile-stat-label">Skills Offered</div>
        </div>
        <div className="profile-stat">
          <div className="profile-stat-value">{(user.rating || 0).toFixed(1)}</div>
          <div className="profile-stat-label">Rating</div>
        </div>
      </div>

      <div className="profile-skills-grid">
        <div className="profile-skill-card">
          <div className="profile-skill-card-header">
            <h2 className="profile-skill-title">Skills I Offer</h2>
            <button
              type="button"
              className="profile-add-btn"
              onClick={() => {
                setEditFocus("offer");
                setShowEdit(true);
              }}
            >
              + Add
            </button>
          </div>
          {offered.length === 0 ? (
            <p className="profile-empty">No skills added yet</p>
          ) : (
            <div className="skill-pills offers">
              {offered.map((s) => (
                <span key={s} className="pill pill-offer">{s}</span>
              ))}
            </div>
          )}
        </div>

        <div className="profile-skill-card">
          <div className="profile-skill-card-header">
            <h2 className="profile-skill-title">Skills I Want</h2>
            <button
              type="button"
              className="profile-add-btn"
              onClick={() => {
                setEditFocus("want");
                setShowEdit(true);
              }}
            >
              + Add
            </button>
          </div>
          {wanted.length === 0 ? (
            <p className="profile-empty">No skills added yet</p>
          ) : (
            <div className="skill-pills wants">
              {wanted.map((s) => (
                <span key={s} className="pill pill-want">{s}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <EditProfileModal
          user={user}
          initialFocus={editFocus}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => {
            onUserUpdate(updated);
            setShowEdit(false);
          }}
        />
      )}
    </div>
  );
}

function EditProfileModal({ user, initialFocus, onClose, onSaved }) {
  const [name, setName] = useState(user.name || "");
  const [location, setLocation] = useState(user.location || "");
  const [bio, setBio] = useState(user.bio || "");
  const [skillsOffer, setSkillsOffer] = useState((user.skills_offer || []).join(", "));
  const [skillsWanted, setSkillsWanted] = useState((user.skills_wanted || []).join(", "));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const token = localStorage.getItem("token");

  useEffect(() => {
    const id =
      initialFocus === "offer"
        ? "edit-offer"
        : initialFocus === "want"
          ? "edit-want"
          : initialFocus === "location"
            ? "edit-location"
            : "edit-bio";
    const t = setTimeout(() => {
      const el = document.getElementById(id);
      if (el && typeof el.focus === "function") el.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [initialFocus]);

  const save = async (e) => {
    e.preventDefault();
    if (!token) return;
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`${API}/users/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim() || undefined,
          location: location.trim() || undefined,
          bio: bio.trim() || undefined,
          skills_offer: skillsOffer
            ? skillsOffer.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
          skills_wanted: skillsWanted
            ? skillsWanted.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to save profile");
      }
      const data = await res.json();
      onSaved(data);
    } catch (e2) {
      console.error(e2);
      setError(e2.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal edit-profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Edit Profile</div>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        {error && <div className="modal-error">{error}</div>}
        <form className="modal-form" onSubmit={save}>
          <div className="field-group">
            <div className="field-label">Name</div>
            <input
              id="edit-name"
              type="text"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="field-group">
            <div className="field-label">Location</div>
            <input
              id="edit-location"
              type="text"
              className="field-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
            />
          </div>
          <div className="field-group">
            <div className="field-label">Bio</div>
            <textarea
              id="edit-bio"
              className="field-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about yourself"
              rows={3}
            />
          </div>
          <div className="field-group">
            <div className="field-label">Skills you can teach</div>
            <input
              id="edit-offer"
              className="field-input"
              value={skillsOffer}
              onChange={(e) => setSkillsOffer(e.target.value)}
              placeholder="HTML, Photoshop, JavaScript"
            />
          </div>
          <div className="field-group">
            <div className="field-label">Skills you want to learn</div>
            <input
              id="edit-want"
              className="field-input"
              value={skillsWanted}
              onChange={(e) => setSkillsWanted(e.target.value)}
              placeholder="Python, Video Editing"
            />
          </div>
          <button type="submit" className="hero-button primary full-width" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}

function AuthModal({ mode, onClose, onLogin, error, onSwitchMode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onLogin(email, password);
    setLoading(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {mode === "login" ? "Welcome Back" : "Login"}
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        {error && <div className="modal-error">{error}</div>}
        <form className="modal-form" onSubmit={handleSubmit}>
          <div>
            <div className="field-label">Email</div>
            <input
              type="email"
              className="field-input"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <div className="field-label">Password</div>
            <input
              type="password"
              className="field-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="modal-submit" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        <div className="modal-footer">
          Don&apos;t have an account?{" "}
          <button type="button" onClick={onSwitchMode}>
            Sign up
          </button>
        </div>
      </div>
    </div>
  );
}

function SignupModal({ onClose, onSignup, error, onSwitchMode }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [skillsOffer, setSkillsOffer] = useState("");
  const [skillsWanted, setSkillsWanted] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = {
      name,
      email,
      password,
      location: location || undefined,
      bio: bio || undefined,
      skills_offer: skillsOffer
        ? skillsOffer.split(",").map((s) => s.trim())
        : [],
      skills_wanted: skillsWanted
        ? skillsWanted.split(",").map((s) => s.trim())
        : [],
    };
    await onSignup(payload);
    setLoading(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Create your account</div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        {error && <div className="modal-error">{error}</div>}
        <form className="modal-form" onSubmit={handleSubmit}>
          <div>
            <div className="field-label">Name</div>
            <input
              type="text"
              className="field-input"
              placeholder="Harish"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <div className="field-label">Email</div>
            <input
              type="email"
              className="field-input"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <div className="field-label">Password</div>
            <input
              type="password"
              className="field-input"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <div className="field-label">Location</div>
            <input
              type="text"
              className="field-input"
              placeholder="City, Country"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div>
            <div className="field-label">Short bio</div>
            <textarea
              className="field-textarea"
              placeholder="Tell others what you can teach and what you want to learn."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div>
            <div className="field-label">Skills you can teach</div>
            <input
              type="text"
              className="field-input"
              placeholder="HTML, Photoshop"
              value={skillsOffer}
              onChange={(e) => setSkillsOffer(e.target.value)}
            />
          </div>
          <div>
            <div className="field-label">Skills you want to learn</div>
            <input
              type="text"
              className="field-input"
              placeholder="Python, Video Editing"
              value={skillsWanted}
              onChange={(e) => setSkillsWanted(e.target.value)}
            />
          </div>
          <button className="modal-submit" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
        <div className="modal-footer">
          Already have an account?{" "}
          <button type="button" onClick={onSwitchMode}>
            Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
