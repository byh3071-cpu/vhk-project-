type FormFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: string | null
  type?: 'text' | 'number' | 'date'
  min?: number
  step?: number
  required?: boolean
  className?: string
}

const inputClass =
  'mt-1 w-full rounded border px-3 py-2 border-stone-300 bg-white dark:border-stone-600 dark:bg-stone-800'

export function FormField({
  label,
  value,
  onChange,
  onBlur,
  error,
  type = 'text',
  min,
  step = 1,
  required,
  className,
}: FormFieldProps) {
  return (
    <label className={`block text-sm ${className ?? ''}`}>
      <span className="text-stone-600 dark:text-stone-400">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        required={required}
        min={type === 'number' ? min : undefined}
        step={type === 'number' ? step : undefined}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${error ? 'border-red-500 dark:border-red-500' : ''}`}
      />
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </label>
  )
}
