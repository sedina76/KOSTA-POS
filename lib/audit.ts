type AuditLevel = 'info' | 'warn' | 'error';

export function recordAuditEvent(event: string, data: Record<string, unknown>, level: AuditLevel = 'info') {
  const payload = {
    ts: new Date().toISOString(),
    event,
    ...data,
  };

  const line = `[AUDIT] ${JSON.stringify(payload)}`;

  if (level === 'warn') {
    console.warn(line);
    return;
  }

  if (level === 'error') {
    console.error(line);
    return;
  }

  console.info(line);
}
