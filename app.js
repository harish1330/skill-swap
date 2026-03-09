import { useEffect, useState } from "react";
import "@/App.css";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const Home = () => {
  const helloWorldApi = async () => {
    try {
      const response = await axios.get(`${API}/`);
      console.log(response.data.message);
    } catch (e) {
      console.error(e, `errored out requesting / api`);
    }
  };

  useEffect(() => {
    helloWorldApi();
  }, []);

  return (
    <div>
      <header className="App-header">
        <h1 className="text-3xl font-bold mb-4">SkillSwap</h1>
        <p className="mt-2 mb-6 text-lg">
          Exchange skills with people around the world.
        </p>
        <div className="space-x-4">
          <Link
            to="/register"
            className="px-4 py-2 rounded-full bg-blue-600 text-white"
          >
            Get Started
          </Link>
          <Link
            to="/login"
            className="px-4 py-2 rounded-full border border-blue-600 text-blue-600"
          >
            Login
          </Link>
        </div>
      </header>
    </div>
  );
};

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    bio: "",
    skills_offer: "",
    skills_wanted: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        bio: form.bio || undefined,
        skills_offer: form.skills_offer
          ? form.skills_offer.split(",").map((s) => s.trim())
          : [],
        skills_wanted: form.skills_wanted
          ? form.skills_wanted.split(",").map((s) => s.trim())
          : [],
      };

      await api.post("/auth/register", payload);

      const params = new URLSearchParams();
      params.append("username", form.email);
      params.append("password", form.password);
      const loginRes = await api.post("/auth/login", params);
      localStorage.setItem("token", loginRes.data.access_token);

      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail || "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md bg-white shadow-lg rounded-xl p-6">
        <h2 className="text-2xl font-semibold mb-4 text-center">Create Account</h2>
        {error && (
          <p className="mb-3 text-sm text-red-600 text-center">{error}</p>
        )}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="name"
            type="text"
            placeholder="Name"
            value={form.name}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <textarea
            name="bio"
            placeholder="Short bio"
            value={form.bio}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            rows={3}
          />
          <input
            name="skills_offer"
            type="text"
            placeholder="Skills you can teach (comma separated)"
            value={form.skills_offer}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
          />
          <input
            name="skills_wanted"
            type="text"
            placeholder="Skills you want to learn (comma separated)"
            value={form.skills_wanted}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Signing up..." : "Sign up"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-600 underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.append("username", form.email);
      params.append("password", form.password);
      const res = await api.post("/auth/login", params);
      localStorage.setItem("token", res.data.access_token);

      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail || "Login failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md bg-white shadow-lg rounded-xl p-6">
        <h2 className="text-2xl font-semibold mb-4 text-center">Login</h2>
        {error && (
          <p className="mb-3 text-sm text-red-600 text-center">{error}</p>
        )}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          New here?{" "}
          <Link to="/register" className="text-blue-600 underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await api.get("/auth/me");
        setUser(res.data);
      } catch (err) {
        console.error(err);
        setError("Please login again.");
      } finally {
        setLoading(false);
      }
    };
    fetchMe();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p>{error || "Not authenticated"}</p>
        <button
          onClick={() => navigate("/login")}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white"
        >
          Go to login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
        <button
          onClick={handleLogout}
          className="px-3 py-1 rounded-full border border-gray-300 text-sm"
        >
          Logout
        </button>
      </div>
      <div className="space-y-3">
        <p className="text-gray-700">Email: {user.email}</p>
        {user.bio && <p className="text-gray-700">Bio: {user.bio}</p>}
        <div>
          <h2 className="font-medium">Skills you can teach</h2>
          <div className="flex flex-wrap gap-2 mt-1">
            {user.skills_offer?.length ? (
              user.skills_offer.map((s) => (
                <span
                  key={s}
                  className="px-3 py-1 rounded-full bg-gray-100 text-sm"
                >
                  {s}
                </span>
              ))
            ) : (
              <span className="text-sm text-gray-500">None yet</span>
            )}
          </div>
        </div>
        <div>
          <h2 className="font-medium">Skills you want to learn</h2>
          <div className="flex flex-wrap gap-2 mt-1">
            {user.skills_wanted?.length ? (
              user.skills_wanted.map((s) => (
                <span
                  key={s}
                  className="px-3 py-1 rounded-full bg-gray-100 text-sm"
                >
                  {s}
                </span>
              ))
            ) : (
              <span className="text-sm text-gray-500">None yet</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;


