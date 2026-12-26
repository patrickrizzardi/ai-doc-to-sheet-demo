import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import {
  addDaysTo,
  amountLine,
  collapseSpaces,
  currencyIn,
  labelledValue,
  lastDayOfMonthOf,
  linesOf,
  parseLooseDate,
  titleCaseShouting,
} from './mockSupport.ts';
import type { Found } from './mockSupport.ts';

const END_OF_MONTH = /end of (?:the )?month/i;
const NET_DAYS = /(?:net\s*(\d+)|(\d+)\s*days)/i;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const EMAIL = /[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/;
const NEXT_STEP_WORDS = /\b(call|meeting|demo|quote|proposal|schedule|get back|reply)\b/i;
const PAYMENT_METHOD = /\b(visa|mastercard|amex|american express|maestro|contactless|cash|card)\b/i;
const SENDER_LINE = /^from\s*:\s*"?([^"<]+?)"?\s*(?:<[^>]*>)?\s*$/i;

const firstLineAsName = (lines: ReadonlyArray<string>): Found | null => {
  const [first] = lines;
  return first === undefined ? null : { value: titleCaseShouting(first), quote: first };
};

const dateRule = (label: RegExp, lines: ReadonlyArray<string>): Found | null => {
  const found = labelledValue(lines, label);
  const parsed = found === null ? null : parseLooseDate(found.value);
  if (found === null || parsed === null) {
    return found === null ? null : { ...found };
  }
  return parsed.isAmbiguous
    ? {
        value: parsed.iso,
        quote: found.quote,
        confidence: 'low',
        reason: `Not sure. "${found.value}" could be day/month or month/day, so I read it as day first.`,
      }
    : { value: parsed.iso, quote: found.quote };
};

const dueDateRule = (
  lines: ReadonlyArray<string>,
  invoiceDate: string | null,
  noun: string,
): Found | null => {
  const found = labelledValue(lines, /^due(?:\s+date)?\s*[:.-]\s*(.+)$/i);
  if (found === null) {
    return null;
  }
  if (invoiceDate !== null && END_OF_MONTH.test(found.value)) {
    const lastDay = lastDayOfMonthOf(invoiceDate);
    return {
      value: lastDay.iso,
      quote: found.quote,
      confidence: 'low',
      reason: `Not sure. The ${noun} says "${found.value}", so I guessed ${lastDay.label}.`,
    };
  }
  const netMatch = NET_DAYS.exec(found.value);
  const dayCount = Number(netMatch?.[1] ?? netMatch?.[2]);
  if (invoiceDate !== null && netMatch !== null) {
    return {
      value: addDaysTo(invoiceDate, dayCount),
      quote: found.quote,
      confidence: 'low',
      reason: `Not sure. The ${noun} says "${found.value}", so I counted ${dayCount} days from the ${noun} date.`,
    };
  }
  const parsed = parseLooseDate(found.value);
  return parsed === null
    ? {
        value: found.value,
        quote: found.quote,
        confidence: 'low',
        reason: `Not sure. I could not read "${found.value}" as a date.`,
      }
    : { value: parsed.iso, quote: found.quote };
};

const invoiceRules = (lines: ReadonlyArray<string>): Record<string, Found | null> => {
  const invoiceDate = dateRule(/^(?:invoice\s+)?date\s*[:.-]\s*(.+)$/i, lines);
  return {
    vendor: firstLineAsName(lines),
    invoice_number: labelledValue(
      lines,
      /^invoice\s*(?:no\.?|number|#)\s*[:.-]?\s*([A-Za-z0-9-]+)/i,
    ),
    invoice_date: invoiceDate,
    due_date: dueDateRule(lines, invoiceDate?.value ?? null, 'invoice'),
    bill_to: labelledValue(lines, /^bill(?:ed)?\s+to\s*[:.-]\s*(.+)$/i),
    currency: currencyIn(lines),
    subtotal: amountLine(lines, /^sub\s*-?\s*total\b/i),
    vat: amountLine(lines, /^(?:vat|tax|gst)\b/i),
    total: amountLine(lines, /^(?:grand\s+)?total\b/i),
  };
};

const receiptRules = (lines: ReadonlyArray<string>): Record<string, Found | null> => {
  const paymentLine = lines.find((line) => PAYMENT_METHOD.test(line));
  const paymentWord = paymentLine === undefined ? undefined : PAYMENT_METHOD.exec(paymentLine)?.[1];
  return {
    merchant: firstLineAsName(lines),
    receipt_date: dateRule(/^date\s*[:.-]\s*(.+)$/i, lines),
    payment_method:
      paymentLine === undefined || paymentWord === undefined
        ? null
        : { value: paymentWord.toLowerCase(), quote: collapseSpaces(paymentLine) },
    currency: currencyIn(lines),
    subtotal: amountLine(lines, /^sub\s*-?\s*total\b/i),
    tax: amountLine(lines, /^(?:vat|tax|gst)\b/i),
    total: amountLine(lines, /^(?:grand\s+)?total\b/i),
  };
};

const leadEmailRules = (lines: ReadonlyArray<string>): Record<string, Found | null> => {
  const senderLine = lines.find((line) => SENDER_LINE.test(line));
  const senderName =
    senderLine === undefined ? undefined : SENDER_LINE.exec(senderLine)?.[1]?.trim();
  const emailLine = lines.find((line) => EMAIL.test(line));
  const email = emailLine === undefined ? undefined : EMAIL.exec(emailLine)?.[0];
  const phoneLine = lines.find(
    (line) => PHONE.test(line) && !/^(from|to|date|subject)\s*:/i.test(line),
  );
  const phone = phoneLine === undefined ? undefined : PHONE.exec(phoneLine)?.[1]?.trim();
  const bodyLines = lines.filter((line) => !/^(from|to|cc|date|subject)\s*:/i.test(line));
  const nextStepLine = bodyLines.find((line) => NEXT_STEP_WORDS.test(line));
  return {
    sender_name:
      senderLine === undefined || senderName === undefined
        ? null
        : { value: senderName, quote: senderLine },
    sender_email:
      emailLine === undefined || email === undefined ? null : { value: email, quote: emailLine },
    company: labelledValue(lines, /^company\s*[:.-]\s*(.+)$/i),
    phone:
      phoneLine === undefined || phone === undefined ? null : { value: phone, quote: phoneLine },
    interest: labelledValue(lines, /^subject\s*:\s*(.+)$/i),
    next_step: nextStepLine === undefined ? null : { value: nextStepLine, quote: nextStepLine },
  };
};

const RULES_BY_KIND: Record<
  DocumentKind,
  (lines: ReadonlyArray<string>) => Record<string, Found | null>
> = {
  invoice: invoiceRules,
  receipt: receiptRules,
  lead_email: leadEmailRules,
};

export const mockFindingsFor = (kind: DocumentKind, text: string): Record<string, Found | null> =>
  RULES_BY_KIND[kind](linesOf(text));
