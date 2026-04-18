import { Router, Response } from 'express';
import { Appointment } from '../models/Appointment';
import { WorkerService } from '../models/WorkerService';
import { Availability } from '../models/Availability';
import { Business } from '../models/Business';
import { User } from '../models/User';
import { authMiddleware, AuthRequest } from '../middleware/auth';

function toMins(t: string) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
function fromMins(m: number) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function calcEnd(startTime: string, durationMins: number) {
  const [h, m] = startTime.split(':').map(Number);
  const end = new Date(0, 0, 0, h, m + durationMins);
  return `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
}

const router = Router();

// POST /api/appointments — customer books
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { workerId, serviceId, businessId, date, startTime, notes } = req.body;

    // Enforce 2-week booking limit
    const [y, m, d] = date.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 14);
    if (target > maxDate) {
      res.status(400).json({ error: 'לא ניתן לקבוע תור מעל שבועיים קדימה' }); return;
    }

    // Customer can only book within their own business
    if (req.user?.role === 'customer') {
      const customer = await User.findById(req.user.id).select('businessId');
      if (customer?.businessId?.toString() !== businessId) {
        res.status(403).json({ error: 'לקוח יכול לקבוע תורים רק בעסק שלו' }); return;
      }
    }

    const ws = await WorkerService.findOne({ workerId, serviceId });
    if (!ws) { res.status(400).json({ error: 'Worker does not offer this service' }); return; }

    const appointment = new Appointment({
      customerId: req.user?.id,
      workerId, serviceId, businessId,
      date: new Date(date),
      startTime,
      endTime: calcEnd(startTime, ws.duration),
      totalPrice: ws.price,
      notes,
      status: 'pending',
    });

    await appointment.save();
    res.status(201).json(appointment);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/appointments/my — customer's own appointments
router.get('/my', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await Appointment.find({ customerId: req.user?.id })
      .populate('workerId',   'username firstName lastName')
      .populate('serviceId',  'name')
      .populate('businessId', 'name')
      .sort({ date: -1 });
    res.json(appointments);
  } catch {
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// GET /api/appointments/worker — worker's own appointments
router.get('/worker', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await Appointment.find({ workerId: req.user?.id })
      .populate('customerId', 'username firstName lastName phone')
      .populate('serviceId',  'name')
      .sort({ date: 1, startTime: 1 });
    res.json(appointments);
  } catch {
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// GET /api/appointments/available-slots?workerId=&serviceId=&date=&excludeId=
router.get('/available-slots', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { workerId, serviceId, date, excludeId } = req.query as Record<string, string>;
    if (!workerId || !serviceId || !date) {
      res.status(400).json({ error: 'workerId, serviceId, date required' }); return;
    }

    const [year, mon, day] = date.split('-').map(Number);
    const localDate = new Date(year, mon - 1, day);

    // Enforce 2-week booking limit
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 14);
    if (localDate > maxDate) {
      res.json({ slots: [], message: 'לא ניתן לקבוע תור מעל שבועיים קדימה' }); return;
    }

    const ws = await WorkerService.findOne({ workerId, serviceId });
    if (!ws) { res.status(400).json({ error: 'Worker does not offer this service' }); return; }
    const duration = ws.duration;

    // Check date-specific availability first, then fall back to business hours
    const dateUTC = new Date(Date.UTC(year, mon - 1, day));
    const avail = await Availability.findOne({ workerId, date: dateUTC });

    let dayStart: number, dayEnd: number;

    if (avail) {
      if (!avail.isAvailable) {
        res.json({ slots: [], message: 'העובד לא עובד ביום זה' }); return;
      }
      dayStart = toMins(avail.startTime!);
      dayEnd   = toMins(avail.endTime!);
    } else {
      // Fall back to business working hours
      const worker = await User.findById(workerId).select('businessId');
      const business = worker?.businessId ? await Business.findById(worker.businessId) : null;
      const dayOfWeek = localDate.getDay();
      const bh = business?.workingHours.find(h => h.dayOfWeek === dayOfWeek);
      if (!bh || !bh.isOpen) {
        res.json({ slots: [], message: 'העסק סגור ביום זה' }); return;
      }
      dayStart = toMins(bh.open);
      dayEnd   = toMins(bh.close);
    }

    // Get existing appointments for this worker on this date (exclude cancelled + current)
    const dayStart_ = new Date(year, mon - 1, day, 0, 0, 0, 0);
    const dayEnd_   = new Date(year, mon - 1, day, 23, 59, 59, 999);

    const query: any = {
      workerId,
      date: { $gte: dayStart_, $lte: dayEnd_ },
      status: { $in: ['pending', 'confirmed'] },
    };
    if (excludeId) query['_id'] = { $ne: excludeId };

    const existing = await Appointment.find(query);
    const busy = existing.map(a => ({ s: toMins(a.startTime), e: toMins(a.endTime) }));

    const STEP = 15;
    const slots: string[] = [];
    for (let start = dayStart; start + duration <= dayEnd; start += STEP) {
      const end = start + duration;
      const conflict = busy.some(b => start < b.e && end > b.s);
      if (!conflict) slots.push(fromMins(start));
    }

    res.json({ slots, duration });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/appointments/:id/customer-reschedule — customer reschedules their own appointment
// Allowed only if > 1 hour until the appointment; can switch worker (same service) or keep same
router.patch('/:id/customer-reschedule', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await Appointment.findById(req.params['id']);
    if (!appointment) { res.status(404).json({ error: 'תור לא נמצא' }); return; }

    if (appointment.customerId.toString() !== req.user?.id) {
      res.status(403).json({ error: 'אין הרשאה לשנות תור זה' }); return;
    }
    if (!['pending', 'confirmed'].includes(appointment.status)) {
      res.status(409).json({ error: 'לא ניתן לשנות תור שהושלם או בוטל' }); return;
    }

    // Enforce 1-hour minimum notice
    const [y, m, d] = appointment.date.toISOString().split('T')[0].split('-').map(Number);
    const [ah, am] = appointment.startTime.split(':').map(Number);
    const apptTime = new Date(y, m - 1, d, ah, am);
    if (apptTime.getTime() - Date.now() < 60 * 60 * 1000) {
      res.status(409).json({ error: 'לא ניתן לשנות תור פחות משעה לפני המועד' }); return;
    }

    const { workerId, date, startTime } = req.body;
    if (!date || !startTime) {
      res.status(400).json({ error: 'date ו-startTime נדרשים' }); return;
    }

    // Enforce 2-week limit on new date
    const [ny, nm, nd] = date.split('-').map(Number);
    const target = new Date(ny, nm - 1, nd);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 14);
    if (target > maxDate) {
      res.status(400).json({ error: 'לא ניתן לקבוע תור מעל שבועיים קדימה' }); return;
    }

    const newWorkerId = workerId || appointment.workerId;
    const ws = await WorkerService.findOne({ workerId: newWorkerId, serviceId: appointment.serviceId });
    if (!ws) { res.status(400).json({ error: 'העובד לא מציע שירות זה' }); return; }

    appointment.workerId  = newWorkerId;
    appointment.date      = new Date(date);
    appointment.startTime = startTime;
    appointment.endTime   = calcEnd(startTime, ws.duration);
    appointment.totalPrice = ws.price;
    await appointment.save();

    res.json(appointment);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/appointments/:id — admin edits appointment (only if pending/confirmed)
router.patch('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await Appointment.findById(req.params['id']);
    if (!appointment) { res.status(404).json({ error: 'תור לא נמצא' }); return; }

    // Ownership: super-admin → all; admin → only their business
    if (req.user?.role !== 'super-admin') {
      const business = await Business.findById(appointment.businessId);
      if (!business || business.adminId.toString() !== req.user?.id) {
        res.status(403).json({ error: 'אין הרשאה לערוך תור זה' }); return;
      }
    }

    if (!['pending', 'confirmed'].includes(appointment.status)) {
      res.status(409).json({ error: 'לא ניתן לערוך תור שהושלם או בוטל' }); return;
    }

    const { date, startTime, workerId, notes } = req.body;

    if (date)                appointment.date      = new Date(date);
    if (notes !== undefined) appointment.notes     = notes;
    if (workerId)            appointment.workerId  = workerId;

    if (startTime) {
      appointment.startTime = startTime;
      const ws = await WorkerService.findOne({ workerId: appointment.workerId, serviceId: appointment.serviceId });
      if (ws) {
        appointment.endTime    = calcEnd(startTime, ws.duration);
        appointment.totalPrice = ws.price;
      }
    }

    await appointment.save();
    res.json(appointment);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/appointments/:id/reschedule — worker reschedules their own appointment (no cancel)
router.patch('/:id/reschedule', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await Appointment.findById(req.params['id']);
    if (!appointment) { res.status(404).json({ error: 'תור לא נמצא' }); return; }

    if (appointment.workerId.toString() !== req.user?.id) {
      res.status(403).json({ error: 'אין הרשאה לדחות תור זה' }); return;
    }
    if (!['pending', 'confirmed'].includes(appointment.status)) {
      res.status(409).json({ error: 'לא ניתן לדחות תור שהושלם או בוטל' }); return;
    }

    const { date, startTime } = req.body;
    if (!date || !startTime) {
      res.status(400).json({ error: 'date ו-startTime נדרשים' }); return;
    }

    // Enforce 2-week limit
    const [y, m, d] = date.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 14);
    if (target > maxDate) {
      res.status(400).json({ error: 'לא ניתן לדחות תור מעל שבועיים קדימה' }); return;
    }

    const ws = await WorkerService.findOne({ workerId: appointment.workerId, serviceId: appointment.serviceId });
    if (!ws) { res.status(400).json({ error: 'שירות לא נמצא' }); return; }

    appointment.date      = new Date(date);
    appointment.startTime = startTime;
    appointment.endTime   = calcEnd(startTime, ws.duration);
    await appointment.save();

    res.json(appointment);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/appointments/:id/status — role-checked status update
router.patch('/:id/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!allowed.includes(status)) { res.status(400).json({ error: 'Invalid status' }); return; }

    const appointment = await Appointment.findById(req.params['id']);
    if (!appointment) { res.status(404).json({ error: 'Not found' }); return; }

    const role = req.user?.role;

    if (role === 'user') {
      // Worker: only their own appointments, only confirmed/completed
      if (appointment.workerId.toString() !== req.user?.id) {
        res.status(403).json({ error: 'אין הרשאה לשנות סטטוס תור זה' }); return;
      }
      if (!['confirmed', 'completed'].includes(status)) {
        res.status(403).json({ error: 'עובד יכול לאשר או לסיים תורים בלבד' }); return;
      }
    } else if (role === 'admin') {
      // Admin: only appointments in their business
      const business = await Business.findOne({ adminId: req.user?.id });
      if (!business || appointment.businessId.toString() !== business._id.toString()) {
        res.status(403).json({ error: 'אין הרשאה לשנות סטטוס תור זה' }); return;
      }
    } else if (role !== 'super-admin') {
      res.status(403).json({ error: 'אין הרשאה' }); return;
    }

    appointment.status = status;
    await appointment.save();
    res.json(appointment);
  } catch {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

export default router;
