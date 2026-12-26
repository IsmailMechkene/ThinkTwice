import { Link } from 'react-router'
import { useI18n } from '../i18n/I18nContext'
import Icon from './Icon'
import { ProgressBar } from './ui'

export default function SubjectCard({ subject, stats }) {
  const { t } = useI18n()
  return (
    <Link
      to={`/subject/${subject.id}`}
      className="group flex h-full flex-col rounded-md border border-l-4 border-neutral-200 bg-white p-4 transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
      style={{ borderLeftColor: subject.color }}
    >
      <span className="flex items-start gap-3">
        <span aria-hidden className="text-2xl leading-7">
          {subject.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-snug decoration-1 underline-offset-4 group-hover:underline">{subject.name}</span>
          <span className="mt-0.5 block text-sm text-neutral-600 dark:text-neutral-400">
            {t('subjectCard.chapters', { count: subject.chapters.length })} · {t('subject.questions', { count: subject.questionCount })}
          </span>
        </span>
        <Icon name="arrow" className="mt-1 h-4 w-4 shrink-0 text-neutral-500 transition group-hover:translate-x-0.5" />
      </span>
      <span className="mt-auto block pt-4">
        <ProgressBar value={stats.done} max={stats.total} color={subject.color} label={t('subjectCard.done', { done: stats.done, total: stats.total })} />
        <span className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-neutral-600 dark:text-neutral-400">
          <span>{stats.done ? t('subjectCard.done', { done: stats.done, total: stats.total }) : t('subjectCard.notStarted')}</span>
          {stats.mistakes > 0 && <span className="text-rose-700 dark:text-rose-400">{t('subject.toReviseBadge', { count: stats.mistakes })}</span>}
        </span>
      </span>
    </Link>
  )
}
