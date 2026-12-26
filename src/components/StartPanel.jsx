import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useMistakes } from '../hooks/useMistakes'
import { useProgress } from '../hooks/useProgress'
import { useI18n } from '../i18n/I18nContext'
import { DIFFICULTIES, flashcards, matchesFilter, questions } from '../lib/content'
import { dayKey } from '../lib/date'
import { pickQuestions } from '../lib/quiz'
import { newSeed } from '../lib/random'
import { cardsPath, quizPath } from '../lib/share'
import { isDue } from '../lib/srs'
import Icon from './Icon'
import { Button, Card, Chip, cx, Toggle } from './ui'

const COUNTS = [5, 10, 20, 40]
const DEFAULT_COUNT = 10
// Rough pace used for the time estimate and the default exam length.
const MINUTES_PER_QUESTION = 1.25

// One selectable way to revise. A real radio input: arrow keys and screen readers work for free.
function ModeOption({ value, checked, onChange, icon, title, desc }) {
  return (
    <label
      className={cx(
        'flex cursor-pointer items-start gap-3 rounded-md border p-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500',
        checked
          ? 'border-accent-600 bg-accent-50 dark:border-accent-400 dark:bg-accent-950'
          : 'border-neutral-300 hover:border-neutral-500 dark:border-neutral-700 dark:hover:border-neutral-500',
      )}
    >
      <input type="radio" name="revision-mode" value={value} checked={checked} onChange={() => onChange(value)} className="mt-1 h-4 w-4 shrink-0 accent-accent-600" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-neutral-600 dark:text-neutral-400">{desc}</span>
      </span>
      <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-neutral-500" />
    </label>
  )
}

// Second half of every setup screen: how to revise the selection, then one Start button.
// The settings live in the URL: ?mode=exam|cards|mistakes&count=20|all&min=30&prio=0
export default function StartPanel({ filter, setFilter, params, update, scope, showOptions = true }) {
  const navigate = useNavigate()
  const { progress } = useProgress()
  const { t } = useI18n()
  const { count: mistakeCount } = useMistakes(filter)

  const available = useMemo(() => questions.filter((q) => matchesFilter(q, filter)).length, [filter])
  const cards = useMemo(() => flashcards.filter((f) => matchesFilter(f, filter)), [filter])
  const dueCount = useMemo(() => {
    const today = dayKey()
    return cards.filter((f) => isDue(progress.flashcards[f.id], today)).length
  }, [cards, progress.flashcards])

  // Older links used ?exam=<minutes> for the exam mode.
  const wanted = params.get('mode') || (params.has('exam') ? 'exam' : 'quiz')
  const possible = { quiz: true, exam: true, cards: cards.length > 0, mistakes: mistakeCount > 0 }
  const mode = possible[wanted] ? wanted : 'quiz'

  const count = params.get('count') === 'all' ? 0 : Math.max(1, Number(params.get('count')) || DEFAULT_COUNT)
  const effective = count === 0 ? available : Math.min(count, available)
  const estimate = Math.max(1, Math.round(effective * MINUTES_PER_QUESTION))
  const customMinutes = Number(params.get('min') || params.get('exam'))
  const minutes = customMinutes > 0 ? Math.min(240, customMinutes) : estimate
  const prioritize = params.get('prio') !== '0'
  const cardCount = dueCount || cards.length

  const setMode = (m) =>
    update((p) => {
      p.delete('exam')
      p.delete('min')
      if (m === 'quiz') p.delete('mode')
      else p.set('mode', m)
    })
  const setCount = (n) => update((p) => (n === DEFAULT_COUNT ? p.delete('count') : p.set('count', n === 0 ? 'all' : String(n))))
  const setMinutes = (m) =>
    update((p) => {
      p.delete('exam')
      p.set('mode', 'exam')
      p.set('min', String(m))
    })
  const setPrioritize = (on) => update((p) => (on ? p.delete('prio') : p.set('prio', '0')))

  function start() {
    if (mode === 'cards') return navigate(cardsPath(filter, { all: !dueCount, seed: newSeed() }))
    if (mode === 'mistakes') return navigate(quizPath({ mode: 'revise', filter }))
    if (mode === 'exam') return navigate(quizPath({ mode: 'exam', filter, count, seed: newSeed(), examMinutes: minutes }))
    // A random pick is stored as a seed (tiny link). A weak-first pick depends on your stats,
    // so the chosen questions themselves go in the link.
    if (!prioritize) return navigate(quizPath({ mode: 'quiz', filter, count, seed: newSeed() }))
    const picked = pickQuestions(filter, { count: count || undefined, prioritize: true, stats: progress.questions })
    navigate(quizPath({ mode: 'quiz', filter, questionIds: picked.map((q) => q.id) }))
  }

  const isQuiz = mode === 'quiz' || mode === 'exam'
  const summary = {
    quiz: t('start.sumQuiz', { count: effective, min: estimate }),
    exam: t('start.sumExam', { count: effective, min: minutes }),
    cards: t('start.sumCards', { count: cardCount }),
    mistakes: t('start.sumMistakes', { count: mistakeCount }),
  }[mode]
  const canStart = isQuiz ? available > 0 : true
  const optionCount = (filter.coreOnly ? 1 : 0) + filter.difficulties.length

  const startButton = (className) => (
    <Button className={cx('py-3 text-base', className)} disabled={!canStart} onClick={start}>
      {t(`start.go.${mode}`)} <Icon name="arrow" className="h-4 w-4" />
    </Button>
  )

  return (
    <>
      <Card className="space-y-5 p-4 sm:p-5">
        <fieldset className="space-y-2">
          <legend className="sr-only">{t('start.modeLabel')}</legend>
          <ModeOption value="quiz" checked={mode === 'quiz'} onChange={setMode} icon="quiz" title={t('start.quiz')} desc={t('start.quizDesc')} />
          <ModeOption value="exam" checked={mode === 'exam'} onChange={setMode} icon="timer" title={t('start.exam')} desc={t('start.examDesc')} />
          {possible.cards && (
            <ModeOption value="cards" checked={mode === 'cards'} onChange={setMode} icon="cards" title={t('start.cards')} desc={t('start.cardsDesc', { count: cardCount })} />
          )}
          {possible.mistakes && (
            <ModeOption value="mistakes" checked={mode === 'mistakes'} onChange={setMode} icon="mistakes" title={t('start.mistakes')} desc={t('start.mistakesDesc', { count: mistakeCount })} />
          )}
        </fieldset>

        {isQuiz && (
          <div role="group" aria-label={t('start.howMany')}>
            <p className="mb-2 text-sm font-medium">{t('start.howMany')}</p>
            <div className="flex flex-wrap gap-2">
              {COUNTS.filter((n) => n < available || n === count).map((n) => (
                <Chip key={n} active={count === n} onClick={() => setCount(n)}>
                  {n}
                </Chip>
              ))}
              <Chip active={count === 0} onClick={() => setCount(0)}>
                {t('start.all', { count: available })}
              </Chip>
            </div>
          </div>
        )}

        {mode === 'exam' && (
          <label className="block text-sm">
            <span className="font-medium">{t('setup.timeLimit')}</span>
            <input
              type="number"
              min={1}
              max={240}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(1, Math.min(240, Number(e.target.value) || 1)))}
              className="mt-1 w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-base dark:border-neutral-700"
            />
          </label>
        )}

        {isQuiz && (showOptions || mode === 'quiz') && (
          <details className="group rounded-md border border-neutral-300 dark:border-neutral-700">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3.5 py-3 text-sm font-medium">
              <span>
                {t('start.options')}
                {showOptions && optionCount > 0 && <span className="ml-2 rounded-full bg-accent-600 px-1.5 text-xs text-white">{optionCount}</span>}
              </span>
              <Icon name="arrow" className="h-4 w-4 rotate-90 text-neutral-500 transition group-open:-rotate-90" />
            </summary>
            <div className="space-y-4 border-t border-neutral-200 p-3.5 dark:border-neutral-800">
              {mode === 'quiz' && <Toggle checked={prioritize} onChange={setPrioritize} label={t('setup.prioritize')} hint={t('setup.prioritizeHint')} />}
              {showOptions && (
                <>
                  <Toggle checked={filter.coreOnly} onChange={(coreOnly) => setFilter({ ...filter, coreOnly })} label={t('filter.coreOnly')} hint={t('filter.coreOnlyHint')} />
                  <div role="group" aria-label={t('filter.difficulty')}>
                    <p className="mb-2 text-sm font-medium">{t('filter.difficulty')}</p>
                    <div className="flex flex-wrap gap-2">
                      <Chip active={!filter.difficulties.length} onClick={() => setFilter({ ...filter, difficulties: [] })}>
                        {t('filter.any')}
                      </Chip>
                      {DIFFICULTIES.map((d) => {
                        const on = filter.difficulties.includes(d)
                        return (
                          <Chip
                            key={d}
                            active={on}
                            onClick={() => setFilter({ ...filter, difficulties: on ? filter.difficulties.filter((x) => x !== d) : [...filter.difficulties, d] })}
                          >
                            {t(`difficulty.${d}`)}
                          </Chip>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </details>
        )}

        <div className="hidden lg:block">
          <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-400" aria-live="polite">
            <span className="block font-medium text-neutral-900 dark:text-neutral-100">{scope}</span>
            {canStart ? summary : t('player.widen')}
          </p>
          {startButton('w-full')}
        </div>
      </Card>

      {/* Phones and tablets: Start stays in reach while choosing. */}
      <div className="h-20 lg:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-[calc(3.625rem+env(safe-area-inset-bottom))] z-30 border-t border-neutral-200 bg-[var(--paper)] px-4 py-2.5 md:bottom-0 lg:hidden dark:border-neutral-800">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <p className="min-w-0 flex-1 text-xs text-neutral-600 dark:text-neutral-400">
            <span className="block truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">{scope}</span>
            {canStart ? summary : t('player.widen')}
          </p>
          {startButton('shrink-0')}
        </div>
      </div>
    </>
  )
}
