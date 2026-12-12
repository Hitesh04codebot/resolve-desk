// Mongoose schema for atomic sequential counters (e.g., ticketNumber).
// Used by ticketService via findOneAndUpdate($inc) to prevent duplicate ticket numbers.
const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  seq: {
    type: Number,
    required: true,
    default: 0
  }
});

module.exports = mongoose.model('Counter', counterSchema);
