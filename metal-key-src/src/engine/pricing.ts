// Industrial cost & price engine. Never contains market prices — all prices are user input.
import { CalcError, num } from './validate';

export const markupPrice = (cost: number, markup: number) => num(cost, 'بهای تمام‌شده', { min: 0 }) * (1 + num(markup, 'Markup', { min: 0 }));
export function marginPrice(cost: number, margin: number) {
  num(cost, 'بهای تمام‌شده', { min: 0 }); num(margin, 'Margin', { min: 0 });
  if (margin >= 1) throw new CalcError('margin', 'حاشیه سود باید کمتر از ۱۰۰٪ باشد', 'Margin must be < 100%');
  return cost / (1 - margin);
}
export const rialToToman = (rial: number) => rial / 10;
export const tomanToRial = (toman: number) => toman * 10;

export interface PriceInput {
  netMassKg: number;        // finished part mass, per piece
  buyMassKg: number;        // purchased (raw) mass, per piece
  qty: number;
  pricePerKg: number;       // material price per kg (user-entered)
  scrapPricePerKg?: number; // recoverable chip/scrap value per kg
  processCosts: Record<string, number>; // per piece
  overheadPct?: number;     // % of (material + process)
  engineering?: number;     // lump sum for the batch
  freight?: number;         // lump sum for the batch
  mode: 'markup' | 'margin'; profitPct: number;
  discountPct?: number; taxPct?: number;
}
export function priceBuild(i: PriceInput) {
  const qty = num(i.qty, 'تعداد', { gt: 0, int: true });
  num(i.buyMassKg, 'وزن خرید', { min: 0 }); num(i.netMassKg, 'وزن خالص', { min: 0 });
  if (i.netMassKg > i.buyMassKg + 1e-9) throw new CalcError('mass', 'وزن خالص نمی‌تواند بیشتر از وزن خرید باشد', 'Net mass cannot exceed purchased mass');
  const scrapKg = i.buyMassKg - i.netMassKg;
  const material = i.buyMassKg * num(i.pricePerKg, 'قیمت هر کیلو', { min: 0 });
  const scrapCredit = scrapKg * (i.scrapPricePerKg ?? 0);
  const process = Object.values(i.processCosts).reduce((s, v) => s + num(v, 'هزینه', { min: 0 }), 0);
  const direct = material - scrapCredit + process;
  const overhead = direct * (i.overheadPct ?? 0) / 100;
  const unitCost = direct + overhead + ((i.engineering ?? 0) + (i.freight ?? 0)) / qty;
  const unitPrice = i.mode === 'markup' ? markupPrice(unitCost, i.profitPct / 100) : marginPrice(unitCost, i.profitPct / 100);
  const discount = unitPrice * (i.discountPct ?? 0) / 100;
  const unitNet = unitPrice - discount;
  const tax = unitNet * (i.taxPct ?? 0) / 100;
  return {
    scrapKg, scrapPct: i.buyMassKg > 0 ? scrapKg / i.buyMassKg * 100 : 0, material, scrapCredit, process, overhead, unitCost,
    profit: unitPrice - unitCost, unitPrice, discount, unitNet, tax, unitWithTax: unitNet + tax,
    total: unitNet * qty, totalWithTax: (unitNet + tax) * qty, totalCost: unitCost * qty,
  };
}
