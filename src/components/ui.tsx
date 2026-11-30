import Link from 'next/link';
import type {
	ButtonHTMLAttributes,
	ComponentProps,
	InputHTMLAttributes,
	ReactNode,
	TextareaHTMLAttributes,
} from 'react';

const BUTTON_BASE =
	'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const BUTTON_VARIANT = {
	primary: 'bg-zinc-900 text-white hover:bg-zinc-700',
	secondary: 'border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100',
	danger: 'bg-red-600 text-white hover:bg-red-700',
} as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANT;

export function buttonClass(variant: ButtonVariant = 'primary', extra = '') {
	return `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${extra}`.trim();
}

export function Button({
	variant = 'primary',
	className = '',
	...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
	return <button {...props} className={buttonClass(variant, className)} />;
}

export function ButtonLink({
	variant = 'primary',
	className = '',
	...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
	return <Link {...props} className={buttonClass(variant, className)} />;
}

const FIELD =
	'w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none';

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
	return <input {...props} className={`${FIELD} ${className}`.trim()} />;
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
	return <textarea {...props} className={`${FIELD} ${className}`.trim()} />;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<label className="flex flex-col gap-1 text-sm font-medium text-zinc-800">
			{label}
			{children}
		</label>
	);
}

/** Pesan galat/sukses; `role="alert"` agar terbaca pembaca layar. */
export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' }) {
	const color =
		tone === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-800';
	return (
		<p role="alert" className={`rounded-md border px-3 py-2 text-sm ${color}`}>
			{children}
		</p>
	);
}

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
	return (
		<div className="mb-6 flex flex-wrap items-center justify-between gap-3">
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			{actions}
		</div>
	);
}

const STATUS_STYLE = {
	pending: 'bg-amber-100 text-amber-900',
	paid: 'bg-green-100 text-green-900',
	cancelled: 'bg-zinc-200 text-zinc-700',
} as const;

export function StatusBadge({ status, label }: { status: keyof typeof STATUS_STYLE; label: string }) {
	return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>{label}</span>;
}
