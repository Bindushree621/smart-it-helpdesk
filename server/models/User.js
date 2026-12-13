import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['employee', 'agent', 'admin'], default: 'employee' },
  specialty: { type: String, enum: ['Hardware', 'Software', 'Network', 'Other'], default: 'Other' },
}, { timestamps: true });
export default mongoose.model('User', userSchema);
