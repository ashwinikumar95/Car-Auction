const crypto = require('crypto');
const mongoose = require('mongoose');

// Dealer role is fulfilled by User; dealerId is a stable UUID on the document (_id remains the DB ref key).
const userSchema = new mongoose.Schema({
  dealerId: {
    type: String,
    unique: true,
    default: () => crypto.randomUUID()
  },
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true, select: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
