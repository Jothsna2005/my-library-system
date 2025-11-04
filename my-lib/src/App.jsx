import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000"; // 🔗 Change when deployed
const PENALTY_PER_DAY = 10;
const BORROW_DAYS = 14;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(dateISO, days) {
  const d = new Date(dateISO);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [user, setUser] = useState(null);
  const [books, setBooks] = useState([]);
  const [borrowed, setBorrowed] = useState([]);
  const [selectedTitle, setSelectedTitle] = useState("");

  // Load books from backend
  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const res = await axios.get(`${API_URL}/books`);
        setBooks(res.data);
      } catch (err) {
        console.error("Error fetching books:", err);
        alert("Failed to load books from backend");
      }
    };
    fetchBooks();
  }, []);

  // Load borrowed books for current user
  useEffect(() => {
    const fetchBorrowed = async () => {
      if (!user) return;
      try {
        const res = await axios.get(`${API_URL}/borrowed?email=${user.email}`);
        setBorrowed(res.data);
      } catch (err) {
        console.error("Error fetching borrowed books:", err);
      }
    };
    fetchBorrowed();
  }, [user]);

  const handleLogin = (email, pass) => {
    setUser({ email });
  };

  const handleLogout = () => {
    setUser(null);
    setBorrowed([]);
  };

  // Borrow a book
  const handleBorrow = async () => {
    if (!selectedTitle) return alert("Please choose a book title!");
    const book = books.find((b) => b.title === selectedTitle);
    if (!book) return alert("Book not found!");

    try {
      const res = await axios.post(`${API_URL}/borrow`, {
        userEmail: user.email,
        bookId: book._id,
        borrowDate: todayISO(),
        dueDate: addDaysISO(todayISO(), BORROW_DAYS),
      });

      alert(res.data.message || "Book borrowed successfully!");
      setBorrowed((prev) => [res.data.borrow, ...prev]);
    } catch (err) {
      console.error("Error borrowing book:", err);
      alert("Failed to borrow book");
    }
  };

  // Return a book
  const handleReturn = async (recordId) => {
    try {
      const res = await axios.put(`${API_URL}/return/${recordId}`);
      alert(res.data.message || "Book returned successfully!");
      setBorrowed((prev) =>
        prev.map((r) => (r._id === recordId ? res.data.record : r))
      );
    } catch (err) {
      console.error("Error returning book:", err);
      alert("Failed to return book");
    }
  };

  if (!user) return <Login onLogin={handleLogin} />;

  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <h1>📚 Library Management System</h1>
      <p>
        Logged in as <b>{user.email}</b>{" "}
        <button onClick={handleLogout}>Logout</button>
      </p>

      <h3>Select Book to Borrow</h3>
      <select
        value={selectedTitle}
        onChange={(e) => setSelectedTitle(e.target.value)}
        style={{ width: 300, padding: 6, marginRight: 10 }}
      >
        <option value="">-- Select Book Title --</option>
        {books.map((b) => (
          <option key={b._id} value={b.title}>
            {b.title} — {b.author}
          </option>
        ))}
      </select>
      <button onClick={handleBorrow}>Borrow</button>

      <h3 style={{ marginTop: 30 }}>Borrowed Books</h3>
      <div style={{ border: "1px solid #ccc", padding: 10 }}>
        {borrowed.length === 0 && <p>No borrowed books yet.</p>}
        {borrowed.map((r) => (
          <div
            key={r._id}
            style={{
              borderBottom: "1px solid #eee",
              padding: 6,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <div>
              <b>{r.title}</b> <br />
              Borrowed: {r.borrowDate} | Due: {r.dueDate}
              {r.returnDate && (
                <div>
                  Returned: {r.returnDate} | Penalty: ₹{r.penalty}
                </div>
              )}
            </div>
            {!r.returnDate && (
              <button onClick={() => handleReturn(r._id)}>Return</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- LOGIN COMPONENT ----------------

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pass) return alert("Enter both email and password");

    try {
      const res = await axios.post(`${API_URL}/login`, {
        email,
        password: pass,
      });
      alert(res.data.message);
      onLogin(email, pass);
    } catch (err) {
      if (err.response && err.response.data.message === "❌ User not found") {
        if (window.confirm("User not found. Register new account?")) {
          const reg = await axios.post(`${API_URL}/register`, {
            email,
            password: pass,
          });
          alert(reg.data.message);
          onLogin(email, pass);
        }
      } else {
        alert("Login failed!");
        console.error(err);
      }
    }
  };

  return (
    <div
      style={{
        maxWidth: 400,
        margin: "80px auto",
        padding: 20,
        border: "1px solid #ddd",
        borderRadius: 8,
      }}
    >
      <h2>Login / Register</h2>
      <form onSubmit={submit}>
        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", marginBottom: 10, padding: 8 }}
        />
        <input
          type="password"
          placeholder="Enter password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          style={{ width: "100%", marginBottom: 10, padding: 8 }}
        />
        <button
          type="submit"
          style={{
            width: "100%",
            padding: 10,
            backgroundColor: "#4CAF50",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          Sign In / Register
        </button>
      </form>
    </div>
  );
}
