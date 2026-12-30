CREATE INDEX IF NOT EXISTS members_phone_idx ON members(phone);
CREATE INDEX IF NOT EXISTS memberships_expiry_status_idx ON memberships(expiry,status);
CREATE INDEX IF NOT EXISTS memberships_planId_idx ON memberships(planId);
CREATE INDEX IF NOT EXISTS invoices_date_idx ON invoices(date);
CREATE INDEX IF NOT EXISTS audit_logs_userId_date_idx ON audit_logs(userId,date);
