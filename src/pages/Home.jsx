import { useMemo } from 'react'
import { Link } from 'react-router'
import Icon from '../components/Icon'
import ResumeBanner from '../components/ResumeBanner'
import SubjectPicker from '../components/SubjectPicker'
import { useMistakes } from '../hooks/useMistakes'
import { useProgress } from '../hooks/useProgress'
import { useTitle } from '../hooks/useTitle'
import { profileName, useI18n } from '../i18n/I18nContext'
import { flashcards, questions, subjects } from '../lib/content'
import { dayKey, streakFrom } from '../lib/date'
import { chapterAccuracy, percent } from '../lib/scoring'
import { quizPath, setupPath } from '../lib/share'
import { isDue } from '../lib/srs'

function RowLink({ dot, text, hint, to }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-3.5 border-b border-neutral-200 py-3 transition hover:border-accent-500 dark:border-neutral-800 dark:hover:border-accent-400"
      >
        <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${dot}`} />
        <span className="min-w-0 flex-1">
          <span className="block">{text}</span>
          {hint && <span className="block text-sm text-neutral-600 dark:text-neutral-400">{hint}</span>}
        </span>
        <Icon name="arrow" className="h-4 w-4 shrink-0 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-accent-600 dark:group-hover:text-accent-400" />
      </Link>
    </li>
  )
}

export default function Home() {
  const { progress, currentProfile } = useProgress()
  const { t } = useI18n()
  const { count: mistakes } = useMistakes()
  useTitle('')

  const today = progress.daily[dayKey()]
  const dueCards = useMemo(() => {
    const d = dayKey()
    return flashcards.filter((f) => isDue(progress.flashcards[f.id], d)).length
  }, [progress.flashcards])

  const streak = useMemo(
    () => streakFrom(Object.entries(progress.daily).filter(([, d]) => d.answered || d.cards).map(([k]) => k)),
    [progress.daily],
  )
  const unseen = useMemo(() => questions.filter((q) => !progress.questions[q.id]?.attempts).length, [progress.questions])
  const weakest = useMemo(() => chapterAccuracy(subjects, progress.questions, 3).find((w) => w.pct < 80), [progress.questions])

  const totals = Object.values(progress.questions).reduce(
    (acc, s) => ({ attempts: acc.attempts + s.attempts, correct: acc.correct + s.correct }),
    { attempts: 0, correct: 0 },
  )

  // The most useful next actions, in priority order.
  const plan = []
  if (mistakes) plan.push({ dot: 'bg-rose-500', text: t('home.planMistakes', { count: mistakes }), to: quizPath({ mode: 'revise' }) })
  if (dueCards) plan.push({ dot: 'bg-teal-500', text: t('home.planCards', { count: dueCards }), to: '/flashcards' })
  if (weakest)
    plan.push({
      dot: 'bg-amber-500',
      text: t('home.planWeakest', { chapter: weakest.chapter.title }),
      to: setupPath({ subjectIds: [weakest.subject.id], chapterKeys: [`${weakest.subject.id}/${weakest.chapter.key}`] }),
    })
  if (unseen) plan.push({ dot: 'bg-accent-500', text: t('home.planNew', { count: unseen }), to: '/quiz?mix=1' })

  const tools = [
    { to: '/quiz?mix=1', dot: 'bg-accent-500', text: t('home.toolMix'), hint: t('home.toolMixDesc') },
    { to: '/mistakes', dot: 'bg-rose-500', text: t('home.toolBank'), hint: t('home.toolBankDesc') },
    { to: '/flashcards', dot: 'bg-teal-500', text: t('home.toolCards'), hint: t('home.toolCardsDesc') },
  ]

  return (
    <div>
      <ResumeBanner />
      <section>
        <p className="text-neutral-600 dark:text-neutral-400">{t('home.hi', { name: profileName(currentProfile, t) })}</p>
        <h1 className="mt-1 mb-5 text-3xl leading-tight sm:text-4xl">{t('home.title')}</h1>
        <SubjectPicker />
      </section>

      <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <div className="flex items-baseline justify-between gap-3 border-b-2 border-neutral-900 pb-2 dark:border-neutral-200">
            <h2 className="text-xl font-medium">{t('home.todayPlan')}</h2>
            <span className="text-sm text-neutral-600 dark:text-neutral-400" title={t('home.streakHint', { count: streak })}>
              {streak > 0 && <span aria-hidden className="mr-1.5 inline-block h-2 w-2 bg-marker align-middle" />}
              {t('home.streakBadge', { count: streak })}
            </span>
          </div>
          {plan.length ? (
            <ol>
              {plan.slice(0, 4).map((p) => (
                <RowLink key={p.text} {...p} />
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">{t('home.planDone')}</p>
          )}
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
            {t('home.todayLine', { answered: today?.answered || 0, pct: today?.answered ? percent(today.correct, today.answered) : 0 })}
            {totals.attempts > 0 && ` · ${t('home.accuracy')} ${percent(totals.correct, totals.attempts)}%`}
          </p>
        </section>

        <section>
          <h2 className="border-b-2 border-neutral-900 pb-2 text-xl font-medium dark:border-neutral-200">{t('home.otherWays')}</h2>
          <ul>
            {tools.map((tool) => (
              <RowLink key={tool.to} {...tool} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
