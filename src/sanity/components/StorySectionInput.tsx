'use client'

import { useCallback, useMemo } from 'react'
import { Select } from '@sanity/ui'
import { set, unset, useFormValue, type StringInputProps } from 'sanity'

type Block = { _type?: string; _key?: string; style?: string; children?: { text?: string }[] }

/**
 * Picks one of the story's sections (its H2 headings) for a gallery to sit
 * under. Stores the heading's key, so renaming the heading keeps the gallery
 * in place; deleting it leaves a value validation flags (see caseStudy.ts).
 */
export function StorySectionInput(props: StringInputProps) {
  const { elementProps, onChange, value, readOnly } = props
  const body = useFormValue(['body']) as Block[] | undefined

  const sections = useMemo(
    () =>
      (body ?? [])
        .filter((b) => b._type === 'block' && b.style === 'h2' && b._key)
        .map((b) => ({ key: b._key as string, title: (b.children ?? []).map((c) => c.text ?? '').join('').trim() || 'Untitled section' })),
    [body],
  )
  const missing = value && !sections.some((s) => s.key === value)

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const next = event.currentTarget.value
      onChange(next ? set(next) : unset())
    },
    [onChange],
  )

  return (
    <Select {...elementProps} value={value ?? ''} onChange={handleChange} readOnly={readOnly}>
      <option value="">Choose a section…</option>
      {missing && <option value={value}>(A section that was removed)</option>}
      {sections.map((s) => (
        <option key={s.key} value={s.key}>
          {s.title}
        </option>
      ))}
    </Select>
  )
}
