export type StoredOrderLine = {
  id?: number;
  name: string;
  price: number;
  quantity: number;
  lineTotal?: number;
};

export type StoredOrderPayload = {
  items: StoredOrderLine[];
  method?: string;
  status?: 'completed' | 'void' | 'refunded';
  operator?: {
    id: number;
    name: string;
    username: string;
    role: string;
  };
  statusMeta?: {
    at: string;
    by: {
      id: number;
      name: string;
      username: string;
      role: string;
    };
    note?: string;
  };
};

function padOrderId(id: number) {
  return String(id).padStart(6, '0');
}

export function formatReceiptNumber(orderId: number, createdAt: Date) {
  const year = createdAt.getFullYear();
  const month = String(createdAt.getMonth() + 1).padStart(2, '0');
  const day = String(createdAt.getDate()).padStart(2, '0');
  return `KST-${year}${month}${day}-${padOrderId(orderId)}`;
}

export function parseStoredOrderItems(raw: string): StoredOrderPayload {
  try {
    const parsed = JSON.parse(raw) as Partial<StoredOrderPayload>;
    const items = Array.isArray(parsed?.items)
      ? parsed.items.map((item) => ({
          id: typeof item.id === 'number' ? item.id : undefined,
          name: String(item.name || 'Item'),
          price: Number(item.price || 0),
          quantity: Number(item.quantity || 0),
          lineTotal: Number(item.lineTotal || Number(item.price || 0) * Number(item.quantity || 0)),
        }))
      : [];

    return {
      items,
      method: parsed?.method ? String(parsed.method) : undefined,
      status: parsed?.status === 'void' || parsed?.status === 'refunded' ? parsed.status : 'completed',
      operator:
        parsed?.operator &&
        typeof parsed.operator.id === 'number' &&
        typeof parsed.operator.name === 'string' &&
        typeof parsed.operator.username === 'string' &&
        typeof parsed.operator.role === 'string'
          ? {
              id: parsed.operator.id,
              name: parsed.operator.name,
              username: parsed.operator.username,
              role: parsed.operator.role,
            }
          : undefined,
      statusMeta:
        parsed?.statusMeta &&
        typeof parsed.statusMeta.at === 'string' &&
        parsed.statusMeta.by &&
        typeof parsed.statusMeta.by.id === 'number' &&
        typeof parsed.statusMeta.by.name === 'string' &&
        typeof parsed.statusMeta.by.username === 'string' &&
        typeof parsed.statusMeta.by.role === 'string'
          ? {
              at: parsed.statusMeta.at,
              by: {
                id: parsed.statusMeta.by.id,
                name: parsed.statusMeta.by.name,
                username: parsed.statusMeta.by.username,
                role: parsed.statusMeta.by.role,
              },
              note: parsed.statusMeta.note ? String(parsed.statusMeta.note) : undefined,
            }
          : undefined,
    };
  } catch {
    return {
      items: [],
      method: undefined,
      status: 'completed',
      operator: undefined,
      statusMeta: undefined,
    };
  }
}
