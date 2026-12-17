const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name must be at most 50 characters']
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address']
    },
    password: {
      type: String,
      required: true,
      minlength: [8, 'Password must be at least 8 characters long']
    },
    bio: {
      type: String,
      default: 'Hello! I am using this E-Commerce Store.',
      maxlength: [300, 'Bio must be at most 300 characters']
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    profilePic: {
      type: String,
      default: ''
    },
    addresses: [
      {
        label: { type: String, required: true, trim: true, maxlength: 40 },
        street: { type: String, required: true, trim: true, maxlength: 120 },
        city: { type: String, required: true, trim: true, maxlength: 60 },
        state: { type: String, required: true, trim: true, maxlength: 60 },
        postalCode: { type: String, required: true, trim: true, maxlength: 10 },
        phone: { type: String, required: true, trim: true, maxlength: 15 },
        isDefault: { type: Boolean, default: false }
      }
    ]
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
