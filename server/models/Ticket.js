import mongoose from 'mongoose';
const ticketSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, enum: ['Hardware', 'Software', 'Network', 'Other'], default: 'Other' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  suggestions: [{ problem: String, solution: String }],
  comments: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, name: String, text: String, at: { type: Date, default: Date.now } }],
  dueAt: Date,
  resolvedAt: Date,
}, { timestamps: true });
export default mongoose.model('Ticket', ticketSchema);
