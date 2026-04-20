# KOSTA POS Production Readiness Checklist

## Security & Auth
- [ ] Set `SESSION_SECRET` to a long random value in production.
- [ ] Confirm HTTPS termination is enabled and `secure` cookies are active.
- [ ] Verify only admin users can call refund and PO receive endpoints.
- [ ] Verify cashier/admin role routing and UI restrictions.

## Data Integrity
- [ ] Run migration status check (`npx prisma migrate status`).
- [ ] Seed only non-production environments.
- [ ] Confirm order totals and subtotals are cent-safe (server computes totals).

## Testing
- [ ] Run integration suite: `npm run test:integration`.
- [ ] Run build: `npm run build`.
- [ ] Smoke test checkout, receipt print, void, refund, PO receive.

## Observability
- [ ] Capture and retain `[AUDIT]` lines from application logs.
- [ ] Alert on repeated `auth.login_failed` events.
- [ ] Alert on refund/void spikes.

## Backup & Recovery
- [ ] Schedule SQLite backup snapshots (daily minimum).
- [ ] Keep off-host encrypted backups.
- [ ] Test recovery monthly into a staging environment.
- [ ] Document RPO/RTO targets and restoration owner.

## Deployment
- [ ] Ensure `NODE_ENV=production` and required env vars are present.
- [ ] Verify startup health and route accessibility post-deploy.
- [ ] Keep rollback plan (previous image/build) ready.
