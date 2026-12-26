import { useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import FilterPanel from '../components/FilterPanel'
import ResumeBanner from '../components/ResumeBanner'
import StartPanel from '../components/StartPanel'
import SubjectPicker from '../components/SubjectPicker'
import { Card, PageHeader, Segmented, StepTitle } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { questions, subjectById } from '../lib/content'
import { filterFromParams, setupPath, writeFilter } from '../lib/share'

// /quiz        pick one subject; its own page does the rest.
// /quiz?mix=1  one quiz over several subjects (selection and settings in the URL).
export default function QuizSetup() {
  const [params, setParams] = useSearchParams()
  const { t } = useI18n()
  const filter = useMemo(() => filterFromParams(params), [params])
  const mix = params.get('mix') === '1' || filter.subjectIds.length > 1
  // Older links to a single subject (?subject=…&chapter=…) open that subject's page.
  const [redirect] = useState(() => (!mix && filter.subjectIds.length === 1 ? setupPath(filter, params) : null))
  if (redirect) return <Navigate to={redirect} replace />

  const update = (fn) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('mix', '1')
        fn(next)
        return next
      },
      { replace: true },
    )
  const setFilter = (f) => update((p) => writeFilter(p, f))
  const scope =
    filter.subjectIds.length === 0
      ? t('filter.allSubjects')
      : filter.subjectIds.length === 1
        ? subjectById[filter.subjectIds[0]].name
        : t('setup.selectedSubjects', { count: filter.subjectIds.length })

  return (
    <div>
      <PageHeader title={t('setup.title')} subtitle={mix ? t('setup.mixHint') : t('setup.oneHint')} />
      <ResumeBanner />
      <div className="mb-6 max-w-md">
        <Segmented
          label={t('setup.title')}
          value={mix ? 'mix' : 'one'}
          onChange={(v) => setParams(v === 'mix' ? { mix: '1' } : {}, { replace: true })}
          options={[
            { value: 'one', label: t('setup.one') },
            { value: 'mix', label: t('setup.mix') },
          ]}
        />
      </div>

      {mix ? (
        <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[1fr_360px]">
          <section>
            <StepTitle n={1}>{t('setup.chooseSubjects')}</StepTitle>
            <Card className="p-4 sm:p-5">
              <FilterPanel value={filter} onChange={setFilter} items={questions} showDifficulty />
            </Card>
          </section>
          <section className="lg:sticky lg:top-20 lg:self-start">
            <StepTitle n={2}>{t('subject.chooseMode')}</StepTitle>
            <StartPanel filter={filter} setFilter={setFilter} params={params} update={update} scope={scope} showOptions={false} />
          </section>
        </div>
      ) : (
        <SubjectPicker />
      )}
    </div>
  )
}
