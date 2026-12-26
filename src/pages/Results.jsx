import { useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import RichText, { CodeBlock } from '../components/RichText'
import { Explanation, QuestionMeta } from '../components/QuestionCard'
import Icon from '../components/Icon'
import { Button, Card, EmptyState, ProgressBar, scoreColor, SectionTitle } from '../components/ui'
import { LETTERS, questionById } from '../lib/content'
import { percent, summarize, verdictKey } from '../lib/scoring'
import { filterFromParams, quizPath, resultFromParams, resultPath, setupPath } from '../lib/share'
import { useI18n } from '../i18n/I18nContext'
import { RESULT_KEY } from './QuizPlayer'

function loadStoredResult() {
  try {
    return JSON.parse(localStorage.getItem(RESULT_KEY))
  } catch {
    return null
  }
}

// White ring drawn on the gradient banner.
function ScoreRing({ pct }) {
  const { t } = useI18n()
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0" role="img" aria-label={t('results.score', { pct })}>
      <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-neutral-200 dark:stroke-neutral-800" />
      {pct > 0 && (
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="butt"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform="rotate(-90 60 60)"
          style={{ stroke: 'var(--accent)', transition: 'stroke-dasharray 0.8s ease' }}
        />
      )}
      <text x="60" y="69" textAnchor="middle" className="fill-neutral-900 font-display text-[28px] dark:fill-neutral-100">
        {pct}%
      </text>
    </svg>
  )
}

// Compact row: question + both answers; the full explanation unfolds on demand.
function MistakeItem({ answer }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const question = questionById[answer.qid]
  const arranged = answer.order.map((orig, i) => ({ letter: LETTERS[i], orig, text: question.choices[orig] }))
  const chosen = arranged.find((c) => c.orig === answer.chosen)
  const right = arranged.find((c) => c.orig === question.answer)
  return (
    <li className="px-4 py-4 sm:px-5">
      <QuestionMeta question={question} />
      <p className="mt-2 font-medium leading-relaxed">
        <RichText text={question.question} />
      </p>
      <CodeBlock code={question.code} />
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <p className="rounded-lg bg-rose-50 p-2.5 dark:bg-rose-950/40">
          <span className="font-semibold text-rose-700 dark:text-rose-300">{t('results.yourAnswer')}</span>
          {chosen ? <RichText text={`${chosen.letter}. ${chosen.text}`} /> : <em>{t('results.noAnswer')}</em>}
        </p>
        <p className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-950/40">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">{t('results.correct')}</span>
          <RichText text={`${right.letter}. ${right.text}`} />
        </p>
      </div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent-600 dark:text-accent-400"
      >
        {open ? t('results.hide') : t('results.show')}
        <Icon name="arrow" className={`h-3.5 w-3.5 transition ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      {open && (
        <div className="mt-3">
          <Explanation question={question} arranged={arranged} chosen={answer.chosen} />
        </div>
      )}
    </li>
  )
}

export default function Results() {
  const [params] = useSearchParams()
  const { t } = useI18n()
  // The URL holds the whole result (see lib/share.js), so a shared link shows the same page.
  const result = useMemo(() => (params.toString() ? resultFromParams(params, questionById) : null), [params])
  const stored = useMemo(() => (params.toString() ? null : loadStoredResult()), [params])
  const answers = useMemo(() => (result?.answers || []).filter((a) => questionById[a.qid]), [result])
  const summary = useMemo(() => summarize(answers.map((a) => ({ ...a, question: questionById[a.qid] }))), [answers])

  if (stored?.answers?.length) return <Navigate to={resultPath(stored)} replace />
  if (!answers.length) {
    return <EmptyState title={t('results.none')} action={<Button to="/quiz">{t('results.startQuiz')}</Button>} />
  }

  // Answered wrong vs never answered (skipped, or time ran out). Only answered mistakes go to the mistake bank.
  const wrong = answers.filter((a) => !a.correct && a.chosen != null)
  const skipped = answers.filter((a) => a.chosen == null)
  // "New quiz" goes back to the subject just played, with the same chapters ticked.
  const played = filterFromParams(params)
  const playedSubjects = [...new Set(answers.map((a) => questionById[a.qid].subjectId))]
  const newQuiz = setupPath(played.subjectIds.length ? played : { subjectIds: playedSubjects.length === 1 ? playedSubjects : [] })
  const minutes = Math.floor(result.durationSec / 60)

  return (
    <div className="mx-auto max-w-3xl">
      <section className="animate-pop border-b border-neutral-200 pb-8 dark:border-neutral-800">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreRing pct={summary.pct} />
          <div className="min-w-0">
            <p className="eyebrow">
              {t('results.title')} · {t(`mode.${result.mode}`)}
            </p>
            <h1 className="mt-2 text-3xl font-medium sm:text-4xl">{t('results.correctOf', { correct: summary.correct, total: summary.total })}</h1>
            <p className="mt-2 text-neutral-600 dark:text-neutral-400">{t(verdictKey(summary.pct))}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-xs text-neutral-500 sm:justify-start dark:text-neutral-400">
              <span>{t('results.time', { m: minutes, s: result.durationSec % 60 })}</span>
              {wrong.length > 0 && <span>{t('results.toBank', { count: wrong.length })}</span>}
              {skipped.length > 0 && <span>{t('results.skippedChip', { count: skipped.length })}</span>}
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
              {wrong.length > 0 && (
                <Button to={quizPath({ mode: 'revise' })}>
                  {t('results.revise')} <Icon name="arrow" className="h-4 w-4" />
                </Button>
              )}
              <Button to={newQuiz} variant="secondary">
                {t('results.newQuiz')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <SectionTitle>{t('results.byChapter')}</SectionTitle>
      <Card className="space-y-4">
        {summary.chapters.map((c) => (
          <div key={c.key}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="text-neutral-500">{c.subject} · </span>
                {c.chapter}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {c.correct}/{c.total} · {percent(c.correct, c.total)}%
              </span>
            </div>
            <ProgressBar value={c.correct} max={c.total} color={scoreColor(percent(c.correct, c.total))} label={`${c.chapter} ${percent(c.correct, c.total)}%`} />
          </div>
        ))}
      </Card>

      <SectionTitle>{t('results.mistakes', { count: wrong.length })}</SectionTitle>
      {wrong.length === 0 ? (
        <Card className="text-center">{skipped.length ? t('results.noWrong') : t('results.perfect')}</Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {wrong.map((a) => (
              <MistakeItem key={a.qid} answer={a} />
            ))}
          </ul>
        </Card>
      )}

      {skipped.length > 0 && (
        <>
          <SectionTitle hint={t('results.skippedHint')}>{t('results.skipped', { count: skipped.length })}</SectionTitle>
          <Card className="overflow-hidden p-0">
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {skipped.map((a) => (
                <MistakeItem key={a.qid} answer={a} />
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  )
}
