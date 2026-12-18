'use client'

import { useState } from 'react'
import { CalendarDays, CheckCircle2, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type AbsentPerson = { id: string; name: string; jobTitle: string; initial: string; startDate: string; endDate: string; category: 'VACATION' | 'ABSENCE'; labels: string[] }

export function WhoIsOutTabs({ currentOut, upcomingOut }: { currentOut: AbsentPerson[]; upcomingOut: AbsentPerson[] }) {
  return <section aria-labelledby="absences-title" className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 rounded-xl px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e712c] [&::-webkit-details-marker]:hidden">
        <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[#527346]" />
        <h2 id="absences-title" className="flex-1 text-sm font-semibold text-slate-900">Ausencias</h2>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100">
        <PeopleList people={[...currentOut, ...upcomingOut]} />
      </div>
    </details>
  </section>
}

function PeopleList({ people }: { people: AbsentPerson[] }) {
  const [expanded, setExpanded] = useState(false)
  if (!people.length) return <div className="flex items-center gap-2 px-5 py-5 text-xs leading-relaxed text-slate-500"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#527346]" />Sin ausencias registradas para hoy o los próximos 15 días.</div>
  return <div><ul className="divide-y divide-slate-100 px-5">{(expanded ? people : people.slice(0, 3)).map(person => <li key={person.id} className="flex items-start gap-2.5 py-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#edf4e9] text-xs font-semibold text-[#3e712c]">{person.initial}</span><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium leading-snug">{person.name}</p><p className="mt-0.5 text-xs text-slate-500">{person.jobTitle}</p><p className="mt-2 text-xs font-medium text-[#3e712c]">{person.labels.join(' · ')}</p><p className="mt-1 text-xs text-slate-500">{person.startDate === person.endDate ? person.startDate : `${person.startDate} al ${person.endDate}`}</p></div></li>)}</ul>{people.length > 3 && <div className="border-t border-slate-100 px-5 py-2"><Button type="button" variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="w-full text-xs font-semibold text-[#3e712c]">{expanded ? 'Ver menos' : `Ver ${people.length - 3} más`}</Button></div>}</div>
}
