import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { DataCheckResult } from './types';

const orderSchema = z.object({
  id: z.string().min(1),
  item: z.string().min(1),
  itemTotal: z.number(),
  tax: z.number(),
  total: z.number(),
  promo: z.string().nullable(),
});

const ledgerSchema = z.object({
  description: z.string().min(1),
  orders: z.array(orderSchema).min(1),
});

export const ledgerPath = 'examples/data/order-ledger.json';

function cents(value: number): number {
  return Math.round(value * 100);
}

function expectedTax(itemTotal: number): number {
  return Math.round(cents(itemTotal) * 0.08) / 100;
}

export async function validateOrderLedger(rootDir = process.cwd()): Promise<DataCheckResult[]> {
  const file = path.join(rootDir, ledgerPath);
  const raw = await readFile(file, 'utf8');
  const ledger = ledgerSchema.parse(JSON.parse(raw) as unknown);

  return ledger.orders.map((order) => {
    const tax = expectedTax(order.itemTotal);
    const total = (cents(order.itemTotal) + cents(tax)) / 100;
    const promoOk =
      order.promo === 'SAVE10'
        ? cents(order.itemTotal) === 2699
        : order.promo === null && cents(order.itemTotal) === 2999;
    const passed =
      promoOk && cents(order.tax) === cents(tax) && cents(order.total) === cents(total);

    return {
      orderId: order.id,
      passed,
      detail: passed
        ? `${order.id} matches item total ${order.itemTotal.toFixed(2)}, tax ${tax.toFixed(2)}, total ${total.toFixed(2)}.`
        : `${order.id} does not match the 8% tax rule or the SAVE10 discount.`,
    };
  });
}
