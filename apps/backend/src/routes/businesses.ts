import { Router, Response } from 'express';
import { Business } from '../models/Business';
import { Service } from '../models/Service';
import { WorkerService } from '../models/WorkerService';
import { Availability } from '../models/Availability';
import { Appointment } from '../models/Appointment';
import { User } from '../models/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/businesses — public list (active only)
router.get('/', async (_req, res) => {
  try {
    const businesses = await Business.find({ isActive: true })
      .populate('adminId', 'username email firstName lastName')
      .sort({ createdAt: -1 });
    res.json(businesses);
  } catch {
    res.status(500).json({ error: 'Failed to fetch businesses' });
  }
});

// GET /api/businesses/by-slug/:slug — public, used by customer booking page
router.get('/by-slug/:slug', async (req, res) => {
  try {
    const business = await Business.findOne({ slug: req.params['slug'], isActive: true })
      .select('name description category address phone slug');
    if (!business) { res.status(404).json({ error: 'עסק לא נמצא' }); return; }
    res.json(business);
  } catch {
    res.status(500).json({ error: 'Failed to fetch business' });
  }
});

// GET /api/businesses/all — super-admin: all businesses including inactive
router.get('/all', authMiddleware, roleMiddleware('super-admin'), async (_req, res) => {
  try {
    const businesses = await Business.find({})
      .populate('adminId', 'username email firstName lastName')
      .sort({ createdAt: -1 });
    res.json(businesses);
  } catch {
    res.status(500).json({ error: 'Failed to fetch businesses' });
  }
});

// GET /api/businesses/:id — public detail
router.get('/:id', async (req, res) => {
  try {
    const business = await Business.findById(req.params['id'])
      .populate('adminId', 'username email firstName lastName');
    if (!business) { res.status(404).json({ error: 'Business not found' }); return; }
    res.json(business);
  } catch {
    res.status(500).json({ error: 'Failed to fetch business' });
  }
});

// GET /api/businesses/:id/services — public
router.get('/:id/services', async (req, res) => {
  try {
    const services = await Service.find({ businessId: req.params['id'], isActive: true });
    res.json(services);
  } catch {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// GET /api/businesses/:id/workers?serviceId= — public
// When serviceId provided, returns only workers who offer that service + their price/duration
router.get('/:id/workers', async (req, res) => {
  try {
    const { serviceId } = req.query as Record<string, string>;

    if (serviceId) {
      const wss = await WorkerService.find({ businessId: req.params['id'], serviceId, isActive: true })
        .lean();
      const workerIds = wss.map(ws => ws.workerId);
      const workers = await User.find({ _id: { $in: workerIds }, role: 'user', isActive: true })
        .select('-password').lean();

      const priceMap = new Map(wss.map(ws => [ws.workerId.toString(), { price: ws.price, duration: ws.duration }]));
      const result = workers.map(w => ({
        ...w,
        servicePrice:    priceMap.get(w._id.toString())?.price,
        serviceDuration: priceMap.get(w._id.toString())?.duration,
      }));
      res.json(result);
    } else {
      const workers = await User.find({ businessId: req.params['id'], role: 'user', isActive: true })
        .select('-password');
      res.json(workers);
    }
  } catch {
    res.status(500).json({ error: 'Failed to fetch workers' });
  }
});

// GET /api/businesses/:id/appointments — admin only
router.get('/:id/appointments', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await Appointment.find({ businessId: req.params['id'] })
      .populate('customerId', 'username firstName lastName email phone')
      .populate('workerId',   'username firstName lastName')
      .populate('serviceId',  'name baseDuration')
      .sort({ date: 1, startTime: 1 });
    res.json(appointments);
  } catch {
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// POST /api/businesses — super-admin creates business + assigns/creates admin
router.post('/', authMiddleware, roleMiddleware('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      name, description, category, address, phone,
      adminEmail, adminPassword, adminFirstName, adminLastName,
    } = req.body;

    if (!name || !category || !phone) {
      res.status(400).json({ error: 'name, category, phone הם שדות חובה' }); return;
    }
    if (!adminEmail) {
      res.status(400).json({ error: 'adminEmail נדרש' }); return;
    }

    // Find existing admin or create a new one
    let admin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (admin) {
      if (!['admin', 'super-admin'].includes(admin.role)) {
        res.status(409).json({ error: 'המשתמש קיים אך אינו בעל הרשאת admin' }); return;
      }
    } else {
      if (!adminPassword) {
        res.status(400).json({ error: 'adminPassword נדרש ליצירת אדמין חדש' }); return;
      }
      const username = adminEmail.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Date.now();
      admin = new User({
        username,
        email: adminEmail.toLowerCase(),
        password: adminPassword,
        role: 'admin',
        firstName: adminFirstName || '',
        lastName:  adminLastName  || '',
        isActive: true,
      });
      await admin.save();
    }

    const business = new Business({ name, description, category, address, phone, adminId: admin._id, isActive: true });
    await business.save();

    // Link admin to this business
    await User.findByIdAndUpdate(admin._id, { businessId: business._id });

    const populated = await Business.findById(business._id).populate('adminId', 'username email firstName lastName');
    res.status(201).json(populated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/businesses/:id — super-admin edits business details (not workers/services/hours)
router.put('/:id', authMiddleware, roleMiddleware('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, category, slug, address, phone, isActive } = req.body;
    const business = await Business.findById(req.params['id']);
    if (!business) { res.status(404).json({ error: 'עסק לא נמצא' }); return; }

    if (name)        business.name        = name;
    if (description !== undefined) business.description = description;
    if (category)    business.category    = category;
    if (slug)        business.slug        = slug.toLowerCase().trim();
    if (address)     business.address     = { ...business.address, ...address };
    if (phone)       business.phone       = phone;
    if (isActive !== undefined) business.isActive = isActive;

    await business.save();
    const populated = await Business.findById(business._id).populate('adminId', 'username email firstName lastName');
    res.json(populated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/businesses/my/dashboard — admin gets own business
router.get('/my/dashboard', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const [services, workers, appointments] = await Promise.all([
      Service.find({ businessId: business._id, isActive: true }),
      User.find({ businessId: business._id, role: 'user', isActive: true }).select('-password'),
      Appointment.find({ businessId: business._id })
        .populate('customerId', 'username firstName lastName phone')
        .populate('workerId',   'username firstName lastName')
        .populate('serviceId',  'name')
        .sort({ date: -1 })
        .limit(50),
    ]);

    res.json({ business, services, workers, appointments });
  } catch {
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// POST /api/businesses/my/workers — admin adds worker
router.post('/my/workers', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const { firstName, lastName, email, phone, yearsExperience, password = 'Worker@1234' } = req.body;
    if (!firstName || !lastName || !email) {
      res.status(400).json({ error: 'firstName, lastName, email הם שדות חובה' }); return;
    }

    const username = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Date.now();
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) { res.status(409).json({ error: 'אימייל כבר קיים במערכת' }); return; }

    const worker = new User({
      username,
      email: email.toLowerCase(),
      password,
      firstName,
      lastName,
      phone,
      yearsExperience: yearsExperience || 0,
      role: 'user',
      businessId: business._id,
      isActive: true,
    });
    await worker.save();

    const { password: _p, ...safe } = worker.toObject();
    res.status(201).json(safe);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/businesses/my/services — admin adds service
router.post('/my/services', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const { name, description, basePrice, baseDuration } = req.body;
    if (!name || basePrice == null || baseDuration == null) {
      res.status(400).json({ error: 'name, basePrice, baseDuration הם שדות חובה' }); return;
    }

    const service = new Service({ name, description, basePrice, baseDuration, businessId: business._id, isActive: true });
    await service.save();
    res.status(201).json(service);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/businesses/my/services/:id — admin edits service (blocked if future appointments exist)
router.put('/my/services/:id', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const service = await Service.findOne({ _id: req.params['id'], businessId: business._id });
    if (!service) { res.status(404).json({ error: 'שירות לא נמצא' }); return; }

    // Block edit if there are future pending/confirmed appointments for this service
    const futureAppts = await Appointment.countDocuments({
      serviceId: service._id,
      status: { $in: ['pending', 'confirmed'] },
      date: { $gte: new Date() },
    });

    if (futureAppts > 0) {
      res.status(409).json({
        error: `לא ניתן לערוך שירות זה — קיימים ${futureAppts} תורים עתידיים פעילים. יש לבטל אותם תחילה.`,
      });
      return;
    }

    const { name, description, basePrice, baseDuration } = req.body;
    if (name)         service.name         = name;
    if (description !== undefined) service.description = description;
    if (basePrice  != null) service.basePrice  = basePrice;
    if (baseDuration != null) service.baseDuration = baseDuration;
    await service.save();

    res.json(service);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/businesses/my/workers/:workerId/services — get worker's service prices
router.get('/my/workers/:workerId/services', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const records = await WorkerService.find({ workerId: req.params['workerId'], businessId: business._id })
      .populate('serviceId', 'name baseDuration basePrice');
    res.json(records);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/businesses/my/worker-services/:workerId/:serviceId — remove service from worker
router.delete('/my/worker-services/:workerId/:serviceId', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }
    await WorkerService.findOneAndDelete({
      workerId:   req.params['workerId'],
      serviceId:  req.params['serviceId'],
      businessId: business._id,
    });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/businesses/my/worker-services — admin sets price/duration per worker (upsert)
router.post('/my/worker-services', authMiddleware, roleMiddleware('admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const business = await Business.findOne({ adminId: req.user?.id });
    if (!business) { res.status(404).json({ error: 'No business found' }); return; }

    const { workerId, serviceId, price, duration } = req.body;
    if (price == null || duration == null) {
      res.status(400).json({ error: 'price ו-duration הם שדות חובה' }); return;
    }

    const ws = await WorkerService.findOneAndUpdate(
      { workerId, serviceId, businessId: business._id },
      { price: Number(price), duration: Number(duration), isActive: true },
      { upsert: true, new: true }
    );
    res.json(ws);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
