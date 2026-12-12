// Mongoose schema for ticket categories (e.g., Network, Hardware, Access).
// Used by category controller and ticketService for active category validation.
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 40
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Case-insensitive unique index so 'Network' and 'network' cannot both exist.
categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

module.exports = mongoose.model('Category', categorySchema);
