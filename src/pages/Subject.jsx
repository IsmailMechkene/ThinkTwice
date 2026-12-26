import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import Icon from '../components/Icon'
import ResumeBanner from '../components/ResumeBanner'
import StartPanel from '../components/StartPanel'
import { Badge, Button, cx, EmptyState, PageHeader, ProgressBar, StepTitle } from '../components/ui'
import { useProgress } from '../hooks/useProgress'
import { useI18n } from '../i18n/I18nContext'
import { subjectById } from '../lib/content'
import { filterFromParams, writeFilter } from '../lib/share'

function chapterStats(chapter, progress) {
  let done = 0
  let mistakes = 0
  for (const id of chapter.questionIds) {
    if (progress.questions[id]?.attempts) done++
    if (progress.mistakes[id]) mistakes++
  }
  return { done, mistakes }
}

function ChapterRow({ checked, onChange, title, desc, meta, children }) {
  return (
    <label
      className={cx(
        'flex cursor-pointer items-start gap-3.5 rounded-md border p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500',
        checked
          ? 'border-accent-600 bg-accent-50 dark:border-accent-400 dark:bg-accent-950'
          : 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600',
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-1 h-5 w-5 shrink-0 accent-accent-600" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="font-display text-lg leading-snug">{title}</span>
          <span className="shrink-0 text-sm text-neutral-600 dark:text-neutral-400">{meta}</span>
        </span>
        {desc && <span className="mt-0.5 hidden text-sm sm:block text-neutral-600 dark:text-neutral-400">{desc}</span>}
        {children}
      </span>
    </label>
  )
}

// The one place to revise a subject: tick chapters, pick a mode, start.
// Everything lives in the URL (?chapter=…&mode=exam&count=20), so a copied link opens the same setup.
export default function Subject() {
  const { subjectId } = useParams()
  const [params, setParams] = useSearchParams()
  const { progress } = useProgress()
  const { t } = useI18n()
  const subject = subjectById[subjectId]

  const filter = useMemo(() => {
    const p = new URLSearchParams(params)
    p.set('subject', subjectId)
    return filterFromParams(p)
  }, [params, subjectId])

  if (!subject) {
    return <EmptyState title={t('subject.notFound')} action={<Button to="/">{t('common.backHome')}</Button>} />
  }

  const update = (fn) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        fn(next)
        next.delete('subject') // already in the path
        return next
      },
      { replace: true },
    )
  const setFilter = (f) => update((p) => writeFilter(p, f))
  const selected = filter.chapterKeys
  const toggle = (key) => {
    const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]
    // Every chapter ticked is the same as "all chapters".
    setFilter({ ...filter, chapterKeys: next.length === subject.chapters.length ? [] : next })
  }

  const scope =
    selected.length === 0
      ? t('filter.allChapters')
      : selected.length === 1
        ? subject.chapters.find((c) => `${subject.id}/${c.key}` === selected[0])?.title
        : t('subject.selectedChapters', { count: selected.length })

  return (
    <div>
      <Link to="/" className="mb-4 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-accent-700 hover:underline dark:text-accent-300">
        <Icon name="arrow" className="h-4 w-4 rotate-180" /> {t('subject.back')}
      </Link>
      <PageHeader title={subject.name} subtitle={subject.description} />
      <ResumeBanner />

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[1fr_360px]">
        <section>
          <StepTitle n={1}>{t('subject.chooseChapters')}</StepTitle>
          <fieldset className="space-y-2.5">
            <legend className="sr-only">{t('subject.chooseChapters')}</legend>
            <ChapterRow
              checked={selected.length === 0}
              onChange={() => setFilter({ ...filter, chapterKeys: [] })}
              title={t('filter.allChapters')}
              meta={t('subject.questions', { count: subject.questionCount })}
            />
            {subject.chapters.map((c, i) => {
              const key = `${subject.id}/${c.key}`
              const { done, mistakes } = chapterStats(c, progress)
              return (
                <ChapterRow
                  key={key}
                  checked={selected.includes(key)}
                  onChange={() => toggle(key)}
                  title={`${c.order ?? i + 1}. ${c.title}`}
                  desc={c.description}
                  meta={t('subject.questions', { count: c.questionIds.length })}
                >
                  {done > 0 && (
                    <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                      <ProgressBar className="max-w-40" value={done} max={c.questionIds.length} color={subject.color} label={t('subjectCard.done', { done, total: c.questionIds.length })} />
                      <span>{t('subjectCard.done', { done, total: c.questionIds.length })}</span>
                      {mistakes > 0 && <Badge tone="hard">{t('subject.toReviseBadge', { count: mistakes })}</Badge>}
                    </span>
                  )}
                </ChapterRow>
              )
            })}
          </fieldset>
        </section>

        <section className="lg:sticky lg:top-20 lg:self-start">
          <StepTitle n={2}>{t('subject.chooseMode')}</StepTitle>
          <StartPanel filter={filter} setFilter={setFilter} params={params} update={update} scope={scope} />
        </section>
      </div>
    </div>
  )
}
