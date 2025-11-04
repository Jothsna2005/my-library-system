import mongoose from "mongoose";

const borrowSchema = new mongoose.Schema({
  userEmail: String,
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book",
  },
  title: String,
  borrowDate: String,
  dueDate: String,
  returnDate: String,
  penalty: Number,
});

export const Borrow = mongoose.model("Borrow", borrowSchema);
