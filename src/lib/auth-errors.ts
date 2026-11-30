// Better Auth mengirim pesan galat berbahasa Inggris; UI ini berbahasa Indonesia, jadi dipetakan lewat kode.
const MESSAGES: Record<string, string> = {
	INVALID_EMAIL_OR_PASSWORD: 'Email atau password salah.',
	INVALID_EMAIL: 'Format email tidak valid.',
	PASSWORD_TOO_SHORT: 'Password minimal 8 karakter.',
	PASSWORD_TOO_LONG: 'Password terlalu panjang.',
	USER_ALREADY_EXISTS: 'Email ini sudah terdaftar.',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Email ini sudah terdaftar.',
};

export function authErrorMessage(code?: string) {
	return (code && MESSAGES[code]) || 'Terjadi kesalahan. Coba lagi.';
}
