import { Router } from 'express';
import { prisma, serializeJson } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { recordRevenueEvent } from '../../services/revenueService';
import { revenueEventSchema, slotsQuerySchema } from './ads.schemas';

const router = Router();

router.get('/slots', validate({ query: slotsQuerySchema }), async (req, res, next) => {
  try {
    const placement = req.query.placement as string | undefined;
    const slots = await prisma.adSlot.findMany({
      where: {
        isEnabled: true,
        ...(placement ? { placement: placement as never } : {}),
      },
      orderBy: { name: 'asc' },
    });
    res.json({ slots });
  } catch (err) {
    next(err);
  }
});

// Revenue events are recorded server-side by admin/verified ad network webhooks so clients cannot spoof payouts.
router.post(
  '/events',
  authenticate,
  requireRole('ADMIN'),
  validate({ body: revenueEventSchema }),
  async (req, res, next) => {
    try {
      const countryHeader = req.headers['cf-ipcountry'];
      const country = typeof countryHeader === 'string' && /^[A-Za-z]{2}$/.test(countryHeader) ? countryHeader : null;

      const event = await recordRevenueEvent({
        gameId: req.body.gameId,
        adSlotId: req.body.adSlotId ?? null,
        eventType: req.body.eventType,
        grossAmountCents: req.body.grossAmountCents,
        country,
        sessionId: req.body.sessionId ?? null,
      });

      res.status(201).json(serializeJson({ event }));
    } catch (err) {
      next(err);
    }
  },
);

export default router;
