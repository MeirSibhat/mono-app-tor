import { Router, Response } from 'express';
import { Availability } from '../models/Availability';
import { Business } from '../models/Business';
import { User } from '../models/User';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function toMins(t: string) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }

// GET /api/worker/availability?weeks=3
// Returns next N weeks of days with custom availability and business-default fallback info
router.get('/availability', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user?.id;
    const weeks = Math.min(Number(req.query['weeks']) || 3, 4);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + weeks * 7);

    const worker = await User.findById(workerId).select('businessId');
    if (!worker?.businessId) { res.status(404).json({ error: 'עסק לא נמצא' }); return; }

    const business = await Business.findById(worker.businessId);

    const records = await Availability.find({
      workerId,
      date: { $gte: today, $lt: endDate },
    });

    // Map dateStr → record
    const map: Record<string, any> = {};
    records.forEach(r => {
      const d = r.date;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      map[key] = r;
    });

    const days = [];
    const cur = new Date(today);
    while (cur < endDate) {
      const y = cur.getFullYear(), m = cur.getMonth(), d = cur.getDate();
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dow = cur.getDay();
      const bh = business?.workingHours.find(h => h.dayOfWeek === dow);
      const custom = map[dateStr];

      days.push({
        date: dateStr,
        dayOfWeek: dow,
        custom: custom
          ? { isAvailable: custom.isAvailable, startTime: custom.startTime || null, endTime: custom.endTime || null, _id: custom._id.toString() }
          : null,
        businessDefault: bh
          ? { isOpen: bh.isOpen, open: bh.open, close: bh.close }
          : { isOpen: false, open: null, close: null },
      });

      cur.setDate(cur.getDate() + 1);
    }

    res.json({ days, businessName: business?.name || '' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/worker/availability/:dateStr — set custom hours for a specific date
router.put('/availability/:dateStr', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user?.id;
    const { dateStr } = req.params as { dateStr: string };
    const { startTime, endTime, isAvailable } = req.body;

    const [y, m, d] = dateStr.split('-').map(Number);
    const targetDate = new Date(y, m - 1, d);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 21);

    if (targetDate < today) {
      res.status(400).json({ error: 'לא ניתן לשנות זמינות לתאריך שעבר' }); return;
    }
    if (targetDate > maxDate) {
      res.status(400).json({ error: 'לא ניתן לקבוע זמינות מעבר ל-3 שבועות' }); return;
    }
    if (isAvailable && (!startTime || !endTime)) {
      res.status(400).json({ error: 'startTime ו-endTime נדרשים' }); return;
    }
    if (isAvailable && startTime && endTime && toMins(startTime) >= toMins(endTime)) {
      res.status(400).json({ error: 'שעת סיום חייבת להיות אחרי שעת התחלה' }); return;
    }

    const worker = await User.findById(workerId).select('businessId');
    if (!worker?.businessId) { res.status(404).json({ error: 'עסק לא נמצא' }); return; }

    const dateUTC = new Date(Date.UTC(y, m - 1, d));
    const record = await Availability.findOneAndUpdate(
      { workerId, date: dateUTC },
      {
        workerId,
        businessId: worker.businessId,
        date: dateUTC,
        startTime: isAvailable ? startTime : null,
        endTime:   isAvailable ? endTime   : null,
        isAvailable: !!isAvailable,
      },
      { upsert: true, new: true }
    );

    res.json(record);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/worker/availability/:dateStr — remove override, revert to business default
router.delete('/availability/:dateStr', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user?.id;
    const { dateStr } = req.params as { dateStr: string };
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateUTC = new Date(Date.UTC(y, m - 1, d));
    await Availability.findOneAndDelete({ workerId, date: dateUTC });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
