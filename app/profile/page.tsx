import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, BriefcaseBusiness, CalendarDays, ChevronRight, ShieldCheck, UserRound } from 'lucide-react'
import { differenceInMonths } from 'date-fns'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { formatUTC } from '@/lib/format-date'
import { dateKey, todayInMexico } from '@/lib/attendance/dates'
import { calendarDate } from '@/lib/request-dates'
import { RequestHistory } from '@/components/request-history'

export default async function ProfilePage({ searchParams }: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true, name: true, employeeNumber: true, jobTitle: true, email: true, entryDate: true,
      birthDate: true, passwordChanged: true, isRemote: true,
      boss: { select: { name: true, jobTitle: true } },
      balance: { select: { totalDays: true, usedDays: true, pendingDays: true } },
    },
  })
  if (!user) redirect('/login')
  const months = Math.max(0, differenceInMonths(calendarDate(todayInMexico()), calendarDate(dateKey(user.entryDate))))
  const years = Math.floor(months / 12)
  const seniority = [
    years && years + (years === 1 ? ' año' : ' años'),
    months % 12 && months % 12 + (months % 12 === 1 ? ' mes' : ' meses'),
  ].filter(Boolean).join(' y ') || 'Menos de un mes'
  const balance = user.balance
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  const details = [
    ['Correo corporativo', user.email],
    ['Fecha de nacimiento', user.birthDate ? formatUTC(user.birthDate, 'd MMMM yyyy') : 'Sin registrar'],
    ['Fecha de ingreso', formatUTC(user.entryDate, 'd MMMM yyyy')],
    ['Antigüedad', seniority],
    ['Jefe inmediato', user.boss?.name || 'Sin jefe asignado'],
    ['Puesto del jefe', user.boss?.jobTitle || '—'],
  ]
  return <main className="min-h-screen bg-[#f5f7f5] px-4 py-6 text-slate-800 sm:px-6 lg:py-10">
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href="/" className="inline-flex min-h-10 items-center gap-2 text-slate-600 hover:text-green-800"><ArrowLeft className="h-4 w-4" />Volver al inicio</Link>
        <Link href="/profile/password" className="inline-flex min-h-10 items-center gap-2 font-medium text-[#345d27]">
          <ShieldCheck className="h-4 w-4" />{user.passwordChanged ? 'Seguridad de mi cuenta' : 'Cambiar contraseña temporal'}<ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <header className="flex flex-wrap items-center gap-5 rounded-2xl bg-[#203d30] p-6 text-white sm:p-8">
        <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#dcecd5] text-xl font-semibold text-[#203d30]">{initials}</span>
        <div className="min-w-0 flex-auto">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-green-100"><UserRound className="h-4 w-4" />Mi perfil</p>
          <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">{user.name}</h1>
          <p className="mt-2 break-words text-sm text-green-50">#{user.employeeNumber} · {user.jobTitle || 'Colaborador'}{user.isRemote && ' · Remoto'}</p>
        </div>
      </header>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold"><BriefcaseBusiness className="h-5 w-5 text-[#527346]" />Mis datos</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">{details.map(([title, value]) =>
            <div key={title} className="min-w-0"><dt className="text-xs text-slate-500">{title}</dt>
              <dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>)}</dl>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">Para corregir tus datos, contacta a Recursos Humanos.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-5 w-5 text-[#527346]" />Mis vacaciones</h2>
          {balance ? <>
            <div className="my-4 rounded-xl bg-[#edf4e9] p-4 text-[#345d27]">
              <p className="text-xs font-medium">Días disponibles</p>
              <p className="mt-1 text-3xl font-semibold">{balance.totalDays - balance.usedDays - balance.pendingDays}</p>
            </div>
            <dl className="space-y-2 text-sm">
              {[['Asignados', balance.totalDays], ['Aprobados por jefe', balance.usedDays], ['Pendientes de jefe', balance.pendingDays]].map(([key, value]) =>
                <div key={key} className="flex justify-between gap-2"><dt className="text-slate-600">{key}</dt><dd className="font-semibold">{value}</dd></div>)}
            </dl>
          </> : <p className="mt-4 text-sm text-slate-500">Aún no tienes saldo registrado.</p>}
        </section>
      </div>
      <section id="my-requests" className="min-w-0 scroll-mt-5">
        <RequestHistory readOnly userId={user.id} searchParams={{ requestsPage: searchParams?.requestsPage }} />
      </section>
    </div>
  </main>
}
