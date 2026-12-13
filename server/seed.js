import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

await mongoose.connect(process.env.MONGO_URI);
const password = await bcrypt.hash('password123', 10);
const users = [
  { name: 'Admin', email: 'admin@corp.com', role: 'admin' },
  { name: 'Nina Network', email: 'net@corp.com', role: 'agent', specialty: 'Network' },
  { name: 'Hari Hardware', email: 'hw@corp.com', role: 'agent', specialty: 'Hardware' },
  { name: 'Sana Software', email: 'sw@corp.com', role: 'agent', specialty: 'Software' },
  { name: 'Eli Employee', email: 'emp@corp.com', role: 'employee' },
];
for (const u of users) await User.updateOne({ email: u.email }, { $set: { ...u, password } }, { upsert: true });
console.log('Seeded', users.length, 'users (password: password123)');
await mongoose.disconnect();
