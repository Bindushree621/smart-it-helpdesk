import { Router } from 'express';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { auth, allow } from '../middleware/auth.js';
import { analyse, SLA_HOURS } from '../utils/ml.js';

const router = Router();
router.use(auth);
const populate = (q) => q.populate('createdBy', 'name email').populate('assignedTo', 'name specialty');

// Pick the agent with the fewest active tickets, preferring the matching specialty.
async function pickAgent(category) {
  let agents = await User.find({ role: 'agent', specialty: category });
  if (!agents.length) agents = await User.find({ role: 'agent' });
  if (!agents.length) return null;
  const loads = await Promise.all(agents.map((a) =>
    Ticket.countDocuments({ assignedTo: a._id, status: { $in: ['Open', 'In Progress'] } })));
  return agents[loads.indexOf(Math.min(...loads))]._id;
}

router.post('/', allow('employee'), async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) return res.status(400).json({ message: 'Title and description are required' });
    const ai = await analyse(title, description);
    const ticket = await Ticket.create({
      title, description, category: ai.category, priority: ai.priority,
      suggestions: ai.suggestions, createdBy: req.user._id,
      assignedTo: await pickAgent(ai.category),
      dueAt: new Date(Date.now() + SLA_HOURS[ai.priority] * 3600e3),
    });
    res.status(201).json(await populate(Ticket.findById(ticket._id)));
  } catch (e) { next(e); }
});

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'employee') filter.createdBy = req.user._id;
    if (req.user.role === 'agent') filter.assignedTo = req.user._id;
    if (req.query.status) filter.status = req.query.status;
    res.json(await populate(Ticket.find(filter).sort({ createdAt: -1 })));
  } catch (e) { next(e); }
});

router.get('/stats', allow('agent', 'admin'), async (req, res, next) => {
  try {
    const match = req.user.role === 'agent' ? { assignedTo: req.user._id } : {};
    const [byCategory, byStatus, resolved, overdue] = await Promise.all([
      Ticket.aggregate([{ $match: match }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Ticket.find({ ...match, resolvedAt: { $ne: null } }).select('createdAt resolvedAt'),
      Ticket.countDocuments({ ...match, status: { $in: ['Open', 'In Progress'] }, dueAt: { $lt: new Date() } }),
    ]);
    const hrs = resolved.map((t) => (t.resolvedAt - t.createdAt) / 3600e3);
    res.json({ byCategory, byStatus, overdue, avgResolutionHours: hrs.length ? +(hrs.reduce((a, b) => a + b, 0) / hrs.length).toFixed(1) : null });
  } catch (e) { next(e); }
});

router.patch('/:id', allow('agent', 'admin'), async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (req.user.role === 'agent' && String(ticket.assignedTo) !== String(req.user._id))
      return res.status(403).json({ message: 'This ticket is assigned to someone else' });
    const { status, priority, assignedTo } = req.body;
    if (status) {
      ticket.status = status;
      ticket.resolvedAt = ['Resolved', 'Closed'].includes(status) ? ticket.resolvedAt || new Date() : null;
    }
    if (priority) ticket.priority = priority;
    if (assignedTo && req.user.role === 'admin') ticket.assignedTo = assignedTo;
    await ticket.save();
    res.json(await populate(Ticket.findById(ticket._id)));
  } catch (e) { next(e); }
});

router.post('/:id/comments', async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    const mine = [ticket.createdBy, ticket.assignedTo].some((id) => id && String(id) === String(req.user._id));
    if (!mine && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
    if (!req.body.text?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });
    ticket.comments.push({ user: req.user._id, name: req.user.name, text: req.body.text.trim() });
    await ticket.save();
    res.status(201).json(await populate(Ticket.findById(ticket._id)));
  } catch (e) { next(e); }
});

export default router;
