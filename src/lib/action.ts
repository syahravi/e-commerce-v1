import { AppError } from '@/server/errors';

/** State form untuk `useActionState`: `error` berisi pesan yang aman ditampilkan. */
export interface FormState {
	error?: string;
}

/**
 * Dipakai di `catch` pada Server Action. AppError (kesalahan yang disengaja) diubah jadi state form;
 * selain itu dilempar ulang, termasuk redirect()/notFound() milik Next.js yang berupa exception.
 */
export function toFormState(error: unknown): FormState {
	if (error instanceof AppError) return { error: error.message };
	throw error;
}
