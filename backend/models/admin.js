import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: {
    type: String,
    unique: true
  },
  phone: String,
  password: String,

  // 🔥 forgot password fields
  resetToken: String,
  resetTokenExpire: Date
});

export default mongoose.model("User", userSchema);