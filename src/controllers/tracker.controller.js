import CheckoutEvent from "../models/CheckoutEvents.model.js";
import CheckoutSession from "../models/CheckoutSession.model.js";

export const trackCheckoutEvent = async (req, res) => {
  try {
    const { type, sessionId, payload = {}, ts } = req.body;

    if (!type || !sessionId) {
      return res.status(400).json({ ok: false });
    }

    const now = ts ? new Date(ts) : new Date();

    /* ---------- STORE EVENT ---------- */

    await CheckoutEvent.create({
      type,
      sessionId,
      payload,
      ip: req.headers["x-forwarded-for"] || req.socket.remoteAddress,
      userAgent: req.headers["user-agent"],
      createdAt: now
    });

    /* ---------- UPDATE SESSION SUMMARY ---------- */

    const update = {
      $setOnInsert: { firstSeen: now },
      $set: { lastSeen: now }
    };

    if (type === "checkout_view") {
      update.$set.cartCount = payload.cartCount;
      update.$set.cartValue = payload.total;
    }

    if (type === "checkout_cart_snapshot") {
      update.$set.cartCount = payload.items?.length || 0;
      update.$set.cartValue = payload.total;
    }

    if (type === "checkout_order_created") {
      update.$set.completed = true;
      update.$set.paymentMethod = payload.payment;
      update.$set.abandoned = false;
    }

    if (type === "checkout_abandon") {
      update.$set.abandoned = true;
      update.$set.paymentMethod = payload.paymentMethod;
    }

    await CheckoutSession.updateOne(
      { sessionId },
      update,
      { upsert: true }
    );

    return res.json({ ok: true });

  } catch (err) {
    console.error("TRACK ERROR:", err.message);

    // Never break checkout because of analytics
    return res.json({ ok: true });
  }
};


export const getCheckoutAnalytics = async (req, res) => {
  try {

    /* ---------- TOTAL COUNTS ---------- */

    const [
      totalSessions,
      completed,
      abandoned
    ] = await Promise.all([
      CheckoutSession.countDocuments(),
      CheckoutSession.countDocuments({ completed: true }),
      CheckoutSession.countDocuments({ abandoned: true })
    ]);

    /* ---------- AVERAGES ---------- */

    const avgAgg = await CheckoutSession.aggregate([
      {
        $group: {
          _id: null,
          avgCartValue: { $avg: "$cartValue" },
          avgCartCount: { $avg: "$cartCount" }
        }
      }
    ]);

    const avgCartValue = avgAgg[0]?.avgCartValue || 0;
    const avgCartCount = avgAgg[0]?.avgCartCount || 0;

    /* ---------- COD RATE ---------- */

    const codCount = await CheckoutSession.countDocuments({
      paymentMethod: "COD",
      completed: true
    });

    const codRate =
      completed > 0
        ? ((codCount / completed) * 100).toFixed(1)
        : 0;

    /* ---------- RECENT SESSIONS ---------- */

    const recentSessions = await CheckoutSession
      .find()
      .sort({ lastSeen: -1 })
      .limit(20)
      .lean();

    /* ---------- RESPONSE ---------- */

    res.json({
      totalSessions,
      completed,
      abandoned,
      avgCartValue: Math.round(avgCartValue),
      avgCartCount: Math.round(avgCartCount * 10) / 10,
      codRate,
      recentSessions
    });

  } catch (err) {
    console.error("Analytics error:", err);
    res.status(500).json({ ok: false });
  }
};


export const getCheckoutEvents = async (req, res) => {
  try {

    const limit = Math.min(
      Number(req.query.limit) || 50,
      200
    );

    const events = await CheckoutEvent
      .find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      count: events.length,
      events
    });

  } catch (err) {
    console.error("Events error:", err);
    res.status(500).json({ ok: false });
  }
};
