/**
 * Shared input validation. Every form and API payload is parsed with a Zod
 * schema before it reaches a service; anything that does not match is rejected.
 */
import { z } from 'zod';
import { parseRiyalInput } from '../shared/money';

/** Trims, collapses whitespace, strips control characters, and caps length. */
export const cleanText = (maxLength: number) =>
	z
		.string()
		.transform((value) => value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim())
		.pipe(z.string().max(maxLength, `الحد الأقصى ${maxLength} حرفاً`));

export const requiredText = (maxLength: number, requiredMessage = 'هذا الحقل مطلوب') =>
	cleanText(maxLength).pipe(z.string().min(1, requiredMessage));

export const optionalText = (maxLength: number) =>
	cleanText(maxLength)
		.optional()
		.transform((value) => (value ? value : null));

const arabicDigitsToLatin = (value: string) => value.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

export const emailField = z
	.string()
	.trim()
	.toLowerCase()
	.max(254)
	.pipe(z.email('البريد الإلكتروني غير صحيح'));

/** Saudi mobile: 05XXXXXXXX or +9665XXXXXXXX → normalized to +9665XXXXXXXX. */
export const saudiMobileField = z
	.string()
	.transform((value) => arabicDigitsToLatin(value).replace(/[\s-]/g, ''))
	.pipe(z.string().regex(/^(?:\+?966|0)?5\d{8}$/, 'رقم الجوال غير صحيح (مثال: 05XXXXXXXX)'))
	.transform((value) => `+966${value.slice(-9)}`);

/** Saudi commercial registration: 10 digits. */
export const commercialRegistrationField = z
	.string()
	.transform((value) => arabicDigitsToLatin(value).replace(/\s/g, ''))
	.pipe(z.string().regex(/^\d{10}$/, 'رقم السجل التجاري يتكون من 10 أرقام'));

/** Saudi VAT registration number: 15 digits, starts and ends with 3. */
export const vatNumberField = z
	.string()
	.transform((value) => arabicDigitsToLatin(value).replace(/\s/g, ''))
	.pipe(z.string().regex(/^3\d{13}3$/, 'الرقم الضريبي 15 رقماً يبدأ وينتهي بالرقم 3'));

export const uuidField = z.uuid('معرّف غير صالح');

export const quantityField = z.coerce
	.number({ message: 'الكمية غير صحيحة' })
	.int('الكمية يجب أن تكون عدداً صحيحاً')
	.min(1, 'أقل كمية 1')
	.max(10_000, 'أكبر كمية 10,000');

export type FieldErrors = Record<string, string>;

/** Converts Zod issues into `{ fieldName: firstMessage }` for showing under inputs. */
export function toFieldErrors(validationError: z.ZodError): FieldErrors {
	const fieldErrors: FieldErrors = {};
	for (const issue of validationError.issues) {
		const fieldName = String(issue.path[0] ?? 'form');
		fieldErrors[fieldName] ??= issue.message;
	}
	return fieldErrors;
}

/** Reads a FormData into a plain object of strings (files are ignored). */
export function formDataToObject(formData: FormData): Record<string, string> {
	const result: Record<string, string> = {};
	for (const [fieldName, value] of formData.entries()) {
		if (typeof value === 'string') result[fieldName] = value;
	}
	return result;
}

export type FormParseResult<Output> =
	| { ok: true; data: Output; formData: FormData }
	| { ok: false; fieldErrors: FieldErrors; submittedValues: Record<string, string>; formData: FormData };

/** Reads the request body as a form and validates it against a schema. */
export async function parseFormSubmission<Schema extends z.ZodType>(
	request: Request,
	schema: Schema
): Promise<FormParseResult<z.infer<Schema>>> {
	const formData = await request.formData();
	const submittedValues = formDataToObject(formData);
	const parsed = schema.safeParse(submittedValues);
	if (!parsed.success) {
		// Never echo passwords back to the browser.
		delete submittedValues.password;
		delete submittedValues.currentPassword;
		delete submittedValues.newPassword;
		return { ok: false, fieldErrors: toFieldErrors(parsed.error), submittedValues, formData };
	}
	return { ok: true, data: parsed.data, formData };
}

/** Riyal amount typed by staff ("150,000" or "95.50") → integer halalas. */
export const riyalAmountField = z
	.string()
	.transform((value, context) => {
		const halalas = parseRiyalInput(value);
		if (halalas === null) {
			context.addIssue({ code: 'custom', message: 'مبلغ غير صحيح' });
			return z.NEVER;
		}
		return halalas;
	})
	.pipe(z.number().int().min(0).max(100_000_000_000, 'المبلغ كبير جداً'));

/** Empty input → null (e.g. "no approval threshold"). */
export const optionalRiyalAmountField = z
	.string()
	.transform((value) => value.trim())
	.pipe(z.union([z.literal('').transform(() => null), riyalAmountField]));

/** HTML checkboxes send "on" when ticked and nothing when not. */
export const checkboxField = z
	.string()
	.optional()
	.transform((value) => value === 'on');
