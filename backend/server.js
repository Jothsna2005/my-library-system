import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { Book } from "./models/Book.js";
import { Borrow } from "./models/Borrow.js";
import { User } from "./models/User.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

// 🔗 Connect to MongoDB Atlas
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    ssl: true,
    tlsAllowInvalidCertificates: true,
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 20000,
  })
  .then(() => console.log("✅ Connected to MongoDB Atlas"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
  });

// 🧠 Initialize sample books if empty
const seedBooks = async () => {
  const count = await Book.countDocuments();
  if (count === 0) {
    await Book.insertMany([
      { title: "Clean Code", author: "Robert C. Martin" },
      { title: "The Pragmatic Programmer", author: "Andrew Hunt" },
      { title: "Design Patterns", author: "Erich Gamma" },
      { title: "Eloquent JavaScript", author: "Marijn Haverbeke" },
      { title: "Refactoring", author: "Martin Fowler" },
      { title: "Effective Java", author: "Joshua Bloch" },
      { title: "You Don’t Know JS", author: "Kyle Simpson" },
      { title: "Operating System Concepts", author: "Silberschatz" },
      { title: "Computer Networks", author: "Tanenbaum" },
      { title: "Cracking the Coding Interview", author: "Gayle McDowell" },
      { title: "Database System Concepts", author: "Abraham Silberschatz" },
      { title: "Artificial Intelligence", author: "Stuart Russell" },
      { title: "The Mythical Man-Month", author: "Frederick Brooks" },
      { title: "Head First Design Patterns", author: "Eric Freeman" },
      { title: "Introduction to Algorithms", author: "Cormen" },
      { title: "JavaScript: The Good Parts", author: "Douglas Crockford" },
      { title: "Domain-Driven Design", author: "Eric Evans" },
      { title: "The Clean Coder", author: "Robert C. Martin" },
      { title: "Code Complete", author: "Steve McConnell" },
      { title: "Programming Pearls", author: "Jon Bentley" },
    ]);
    console.log("✅ Sample books inserted");
  }
};
seedBooks();

//
// 🧑‍💻 USER REGISTRATION + LOGIN ROUTES
//

// Register new user
app.post("/register", async (req, res) => {
  const { email, password } = req.body;
  try {
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ email, password: hashed });
    await newUser.save();

    res.json({ message: "✅ User registered successfully!" });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// User login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ message: "❌ User not found" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(400).json({ message: "❌ Invalid password" });

    res.json({ message: "✅ Login successful", email: user.email });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

//
// 📚 BOOK + BORROW ROUTES
//

// Get all books
app.get("/books", async (req, res) => {
  const books = await Book.find();
  res.json(books);
});

// Borrow a book
app.post("/borrow", async (req, res) => {
  const { userEmail, bookId, borrowDate, dueDate } = req.body;
  try {
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const existing = await Borrow.findOne({
      userEmail,
      bookId,
      returnDate: { $exists: false },
    });
    if (existing)
      return res.status(400).json({ message: "You already borrowed this book" });

    const borrow = new Borrow({
      userEmail,
      bookId,
      title: book.title,
      borrowDate,
      dueDate,
      returnDate: null,
      penalty: 0,
    });

    await borrow.save();
    res.json({ message: "Book borrowed successfully", borrow });
  } catch (err) {
    console.error("Error borrowing book:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get borrowed books for a user
app.get("/borrowed", async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ message: "Email required" });
  const borrowed = await Borrow.find({ userEmail: email });
  res.json(borrowed);
});

// Return a borrowed book
app.put("/return/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const record = await Borrow.findById(id);
    if (!record) return res.status(404).json({ message: "Record not found" });
    if (record.returnDate)
      return res.status(400).json({ message: "Book already returned" });

    const today = new Date().toISOString().slice(0, 10);
    const diffDays =
      (new Date(today) - new Date(record.dueDate)) / (1000 * 60 * 60 * 24);
    const penalty = diffDays > 0 ? diffDays * 10 : 0;

    record.returnDate = today;
    record.penalty = penalty;
    await record.save();

    res.json({ message: "Book returned successfully", record });
  } catch (err) {
    console.error("Error returning book:", err);
    res.status(500).json({ message: "Server error" });
  }
});

//
// ✅ Default route for Render deployment
//
app.get("/", (req, res) => {
  res.send("📚 Library Management Backend is running successfully!");
});

//
// 🚀 Start server
//
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
