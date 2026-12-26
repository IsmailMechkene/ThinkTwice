import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSubjectStats } from '../hooks/useProgress'
import { useI18n } from '../i18n/I18nContext'
import { subjects } from '../lib/content'
import { setupPath } from '../lib/share'
import Icon from './Icon'
import SubjectCard from './SubjectCard'
import { Card, EmptyState } from './ui'

// "Reseau" finds "Réseau".
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Search box + subject cards. A search also lists matching chapters, which open already selected.
export default function SubjectPicker() {
  const { t } = useI18n()
  const stats = useSubjectStats()
  const [query, setQuery] = useState('')
  const q = plain(query.trim())

  const { cards, chapters } = useMemo(() => {
    if (!q) return { cards: subjects, chapters: [] }
    return {
      cards: subjects.filter((s) => plain(`${s.name} ${s.description}`).includes(q)),
      chapters: subjects.flatMap((s) => s.chapters.filter((c) => plain(`${c.title} ${c.description}`).includes(q)).map((c) => ({ subject: s, chapter: c }))),
    }
  }, [q])

  if (!subjects.length) return <EmptyState title={t('home.noSubjects')}>{t('home.noSubjectsHint')}</EmptyState>

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">{t('home.searchLabel')}</span>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-neutral-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('home.searchPlaceholder')}
          className="w-full rounded-md border border-neutral-300 bg-white py-3 pr-4 pl-12 text-base placeholder:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900"
        />
      </label>
      <p className="sr-only" role="status">
        {q ? t('home.found', { subjects: cards.length, chapters: chapters.length }) : ''}
      </p>

      {q && !cards.length && !chapters.length && <Card className="mt-4 text-center text-neutral-600 dark:text-neutral-400">{t('home.noMatch', { query })}</Card>}

      {cards.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((s) => (
            <li key={s.id}>
              <SubjectCard subject={s} stats={stats[s.id]} />
            </li>
          ))}
        </ul>
      )}

      {chapters.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-medium">{t('home.matchingChapters')}</h2>
          <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {chapters.map(({ subject, chapter }) => (
              <li key={`${subject.id}/${chapter.key}`}>
                <Link
                  to={setupPath({ subjectIds: [subject.id], chapterKeys: [`${subject.id}/${chapter.key}`] })}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/60"
                >
                  <span aria-hidden>{subject.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{chapter.title}</span>
                    <span className="block text-sm text-neutral-600 dark:text-neutral-400">{subject.name}</span>
                  </span>
                  <span className="shrink-0 text-sm text-neutral-600 dark:text-neutral-400">{t('subject.questions', { count: chapter.questionIds.length })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
