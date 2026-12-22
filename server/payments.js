'use strict';
const cfg = require('./config');
// A one-off pass. Nothing renews, so no card is kept and there is nothing to cancel.
module.exports = function payments(db, stripe) {
  return {
    async checkout(user) {
      const s = await stripe.checkout.sessions.create({ mode: 'payment', customer_email: user.email, client_reference_id: String(user.id), line_items: [{ quantity: 1, price_data: { currency: 'gbp', unit_amount: cfg.pence, product_data: { name: `PassUK pass, ${cfg.days} days`, description: 'One payment. It does not renew.' } } }], success_url: cfg.url + '/?paid=1#account', cancel_url: cfg.url + '/#pricing' });
      await db.query('insert into payments (session_id, user_id, pence, days, consent_at) values ($1, $2, $3, $4, now())', [s.id, user.id, cfg.pence, cfg.days]); return s.url;
    },
    async event(ev) {
      const o = ev.data.object;
      if ((ev.type === 'checkout.session.completed' && o.payment_status === 'paid') || ev.type === 'checkout.session.async_payment_succeeded') await db.tx(async c => {
        const p = (await c.query('update payments set paid_at = now(), intent = $2 where session_id = $1 and paid_at is null returning user_id, days', [o.id, typeof o.payment_intent === 'string' ? o.payment_intent : o.payment_intent?.id])).rows[0]; // paid_at makes repeat events harmless
        if (p?.user_id) await c.query("update users set access_until = greatest(coalesce(access_until, now()), now()) + $2 * interval '1 day' where id = $1", [p.user_id, p.days]);
      });
      if (ev.type === 'charge.refunded' && o.refunded) await db.tx(async c => {
        const p = (await c.query('update payments set refunded_at = now() where intent = $1 and refunded_at is null and paid_at is not null returning user_id, days', [typeof o.payment_intent === 'string' ? o.payment_intent : o.payment_intent?.id])).rows[0];
        if (p?.user_id) await c.query("update users set access_until = access_until - $2 * interval '1 day' where id = $1", [p.user_id, p.days]);
      });
    }
  };
};
