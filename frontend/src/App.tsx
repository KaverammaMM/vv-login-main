import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  PublicUser,
  SignupBody,
  UpdateAccountBody,
} from "../../shared/types";
import { apiRequest } from "./api";

type Message = { text: string; success: boolean } | null;
type ProfileStep = "credentials" | "edit" | null;

const userStorageKey = "vvUser";

function readSavedUser(): PublicUser | null {
  const saved = localStorage.getItem(userStorageKey);
  if (!saved) return null;

  try {
    const user: unknown = JSON.parse(saved);
    if (
      typeof user === "object" &&
      user !== null &&
      "id" in user &&
      "name" in user &&
      "email" in user &&
      "dept" in user &&
      typeof user.id === "string" &&
      typeof user.name === "string" &&
      typeof user.email === "string" &&
      typeof user.dept === "string"
    ) {
      return { id: user.id, name: user.name, email: user.email, dept: user.dept };
    }
  } catch (error) {
    console.warn("Could not read the saved user profile:", error);
  }

  localStorage.removeItem(userStorageKey);
  return null;
}

function App() {
  const [user, setUser] = useState<PublicUser | null>(readSavedUser);
  const [authNotice, setAuthNotice] = useState<Message>(null);

  function signIn(nextUser: PublicUser): void {
    localStorage.setItem(userStorageKey, JSON.stringify(nextUser));
    setAuthNotice(null);
    setUser(nextUser);
  }

  function signOut(notice: string): void {
    localStorage.removeItem(userStorageKey);
    setUser(null);
    setAuthNotice({ text: notice, success: true });
  }

  return user ? (
    <div className="dashboard-page">
      <Dashboard
        user={user}
        onLogout={() => signOut("You have been logged out.")}
        onDelete={() => signOut("Your account has been deleted.")}
      />
    </div>
  ) : (
    <AuthScreen onSignIn={signIn} notice={authNotice} />
  );
}

interface AuthScreenProps {
  onSignIn: (user: PublicUser) => void;
  notice: Message;
}

function AuthScreen({ onSignIn, notice }: AuthScreenProps) {
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState<Message>(notice);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileStep, setProfileStep] = useState<ProfileStep>(null);
  const [profileUser, setProfileUser] = useState<PublicUser | null>(null);
  const [profilePassword, setProfilePassword] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileEditEmail, setProfileEditEmail] = useState("");
  const [profileDept, setProfileDept] = useState("");
  const [profileMessage, setProfileMessage] = useState<Message>(null);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMessage(notice);
  }, [notice]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutsideMenu(event: MouseEvent): void {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", closeOutsideMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutsideMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  async function submitLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);
    const data: LoginBody = {
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    };

    try {
      const { ok, result } = await apiRequest("/api/login", "POST", data);
      if (ok && result.user) {
        onSignIn(result.user);
        return;
      }
      setMessage({ text: result.message, success: false });
    } catch (error) {
      setMessage({ text: errorMessage(error), success: false });
    } finally {
      setLoading(false);
    }
  }

  async function submitSignup(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const data: SignupBody = {
      name: String(formData.get("name")),
      email: String(formData.get("email")),
      dept: String(formData.get("dept")),
      password: String(formData.get("password")),
    };

    try {
      const { ok, result } = await apiRequest("/api/signup", "POST", data);
      setMessage({ text: result.message, success: ok });
      if (ok) {
        form.reset();
        setActiveTab("login");
      }
    } catch (error) {
      setMessage({ text: errorMessage(error), success: false });
    } finally {
      setLoading(false);
    }
  }

  function openProfileEditor(): void {
    setMenuOpen(false);
    setProfileUser(null);
    setProfilePassword("");
    setProfileEmail("");
    setProfileName("");
    setProfileEditEmail("");
    setProfileDept("");
    setProfileMessage(null);
    setProfileStep("credentials");
  }

  function closeProfileEditor(): void {
    setProfileStep(null);
    setProfileUser(null);
    setProfilePassword("");
    setProfileMessage(null);
  }

  async function verifyProfileCredentials(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setLoading(true);
    setProfileMessage(null);
    const formData = new FormData(event.currentTarget);
    const credentials: LoginBody = {
      email: String(formData.get("profileEmail")),
      password: String(formData.get("profilePassword")),
    };

    try {
      const { ok, result } = await apiRequest("/api/login", "POST", credentials);
      if (!ok || !result.user) {
        setProfileMessage({ text: result.message, success: false });
        return;
      }

      setProfileUser(result.user);
      setProfilePassword(credentials.password);
      setProfileName(result.user.name);
      setProfileEditEmail(result.user.email);
      setProfileDept(result.user.dept);
      setProfileStep("edit");
    } catch (error) {
      setProfileMessage({ text: errorMessage(error), success: false });
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!profileUser || !profilePassword) return;

    setLoading(true);
    setProfileMessage(null);
    const data: UpdateAccountBody = {
      id: profileUser.id,
      name: profileName,
      email: profileEditEmail,
      dept: profileDept,
      password: profilePassword,
    };

    try {
      const { ok, result } = await apiRequest("/api/account", "PATCH", data);
      if (!ok || !result.user) {
        setProfileMessage({ text: result.message, success: false });
        return;
      }
      closeProfileEditor();
      onSignIn(result.user);
    } catch (error) {
      setProfileMessage({ text: errorMessage(error), success: false });
    } finally {
      setLoading(false);
    }
  }

  function profileLogout(): void {
    if (!profileUser) {
      setMessage({ text: "You are not signed in.", success: false });
      setMenuOpen(false);
      return;
    }
    closeProfileEditor();
    setMessage({ text: "You have been logged out.", success: true });
  }

  return (
    <>
      <nav className="profile-nav" aria-label="Account menu" ref={menuRef}>
        <button
          className="profile-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="profile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          Profile
        </button>
        {menuOpen && (
          <div className="profile-dropdown" id="profile-menu">
            <p>{profileUser ? `Signed in as ${profileUser.name}` : "Sign in to edit your account."}</p>
            <button className="dropdown-item" type="button" onClick={openProfileEditor}>
              Edit Profile
            </button>
            <button className="dropdown-item" type="button" onClick={profileLogout}>
              Logout
            </button>
          </div>
        )}
      </nav>

      <main className="card">
        <h1>VV Login</h1>
        <div className="tabs" role="tablist" aria-label="Account access">
          <button
            className={`tab${activeTab === "login" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={activeTab === "login"}
            onClick={() => {
              setActiveTab("login");
              setMessage(null);
            }}
          >
            Login
          </button>
          <button
            className={`tab${activeTab === "signup" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={activeTab === "signup"}
            onClick={() => {
              setActiveTab("signup");
              setMessage(null);
            }}
          >
            Sign Up
          </button>
        </div>

        {activeTab === "login" ? (
          <form onSubmit={submitLogin}>
            <label htmlFor="login-email">Email</label>
            <input id="login-email" name="email" type="email" autoComplete="email" required />
            <label htmlFor="login-password">Password</label>
            <input id="login-password" name="password" type="password" autoComplete="current-password" required />
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        ) : (
          <form onSubmit={submitSignup}>
            <label htmlFor="signup-name">Full Name</label>
            <input id="signup-name" name="name" autoComplete="name" required />
            <label htmlFor="signup-email">Email</label>
            <input id="signup-email" name="email" type="email" autoComplete="email" required />
            <label htmlFor="signup-dept">Department</label>
            <input id="signup-dept" name="dept" placeholder="CSE" required />
            <label htmlFor="signup-password">Password</label>
            <input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={6} required />
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        <MessageView message={message} />
      </main>

      {profileStep && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeProfileEditor();
        }}>
          <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title">
            <h2 id="profile-dialog-title">Edit Profile</h2>
            {profileStep === "credentials" ? (
              <form onSubmit={verifyProfileCredentials}>
                <p>Enter your account credentials to continue.</p>
                <label htmlFor="profile-email">Account email</label>
                <input id="profile-email" name="profileEmail" type="email" autoComplete="username" required />
                <label htmlFor="profile-password">Password</label>
                <input id="profile-password" name="profilePassword" type="password" autoComplete="current-password" required />
                <button className="btn" type="submit" disabled={loading}>
                  {loading ? "Verifying..." : "Continue"}
                </button>
                <button className="cancel-btn" type="button" onClick={closeProfileEditor}>Cancel</button>
              </form>
            ) : (
              <form onSubmit={saveProfile}>
                <label htmlFor="profile-name">Full Name</label>
                <input id="profile-name" value={profileName} onChange={(event) => setProfileName(event.target.value)} required />
                <label htmlFor="profile-edit-email">Email</label>
                <input id="profile-edit-email" type="email" value={profileEditEmail} onChange={(event) => setProfileEditEmail(event.target.value)} required />
                <label htmlFor="profile-dept">Department</label>
                <input id="profile-dept" value={profileDept} onChange={(event) => setProfileDept(event.target.value)} required />
                <button className="btn" type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Save Changes"}
                </button>
                <button className="cancel-btn" type="button" onClick={closeProfileEditor}>Cancel</button>
              </form>
            )}
            <MessageView message={profileMessage} />
          </section>
        </div>
      )}
    </>
  );
}

interface DashboardProps {
  user: PublicUser;
  onLogout: () => void;
  onDelete: () => void;
}

function Dashboard({ user, onLogout, onDelete }: DashboardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteMessage, setDeleteMessage] = useState<Message>(null);
  const [loading, setLoading] = useState(false);

  async function deleteAccount(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!window.confirm("Are you sure? This action cannot be undone.")) return;

    setLoading(true);
    setDeleteMessage(null);
    const data: DeleteAccountBody = { id: user.id, password: deletePassword };
    try {
      const { ok, result } = await apiRequest("/api/account", "DELETE", data);
      setDeleteMessage({ text: result.message, success: ok });
      if (ok) {
        setDeletePassword("");
        onDelete();
      }
    } catch (error) {
      setDeleteMessage({ text: errorMessage(error), success: false });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="card dashboard-card">
      <h1>Dashboard</h1>
      <p className="welcome">Hello, <strong>{user.name}</strong> 👋</p>
      <p>You are logged in as <span>{user.email}</span></p>
      <p>Dept: <strong>{user.dept || "Not set"}</strong></p>
      <button className="btn" type="button" onClick={onLogout}>Logout</button>
      <button className="danger-btn" type="button" onClick={() => setDeleteOpen(true)}>
        Delete Account
      </button>

      {deleteOpen && (
        <form className="delete-form" onSubmit={deleteAccount}>
          <p className="delete-warning">This permanently deletes your account and its data from the server.</p>
          <label htmlFor="delete-password">Enter your password to confirm</label>
          <input
            id="delete-password"
            type="password"
            autoComplete="current-password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            required
          />
          <button className="danger-btn" type="submit" disabled={loading}>
            {loading ? "Deleting..." : "Permanently Delete Account"}
          </button>
          <button
            className="cancel-btn"
            type="button"
            onClick={() => {
              setDeleteOpen(false);
              setDeletePassword("");
              setDeleteMessage(null);
            }}
          >
            Cancel
          </button>
          <MessageView message={deleteMessage} />
        </form>
      )}
    </main>
  );
}

function MessageView({ message }: { message: Message }) {
  if (!message) return null;
  return <p className={`message ${message.success ? "success" : "error"}`} role="status">{message.text}</p>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default App;
