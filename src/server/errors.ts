import { ZodError, type ZodType } from 'zod';

/** Kesalahan yang aman ditampilkan ke pengguna (pesan sudah dalam bahasa Indonesia). */
export class AppError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'AppError';
	}
}

/** Validasi di backend; pesan pertama dari zod dijadikan AppError. */
export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
	const result = schema.safeParse(input);
	if (result.success) return result.data;
	throw new AppError(firstIssue(result.error));
}

function firstIssue(error: ZodError) {
	return error.issues[0]?.message ?? 'Data tidak valid.';
}
