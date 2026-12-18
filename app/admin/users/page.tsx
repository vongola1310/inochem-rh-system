import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { RegisterEmployeeForm } from '@/components/admin/register-employee-form'
import { EmployeesTable } from '@/components/admin/employees-table'
import { RefreshCw, Users, UserPlus, Building2, ArrowLeft, UserCheck, Archive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { syncAllBalances } from '@/app/actions/sync-balances'
import Link from 'next/link'


export default async function UsersPage() {
  const session = await auth()
  
  if ((session?.user as any)?.role !== 'HR') {
    redirect('/')
  }

  // 1. OBTENEMOS TODOS LOS EMPLEADOS
  const allEmployees = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, employeeNumber: true,
      jobTitle: true, entryDate: true, role: true, isBlacklisted: true,
      balance: { select: { totalDays: true, usedDays: true, pendingDays: true } },
      boss: { select: { name: true, jobTitle: true } }
    },
    orderBy: { name: 'asc' }
  })

  // Lista simplificada para el select del formulario de registro
  const potentialBosses = allEmployees.filter(e => !e.isBlacklisted).map(e => ({
    id: e.id,
    name: e.name,
    jobTitle: e.jobTitle,
    email: e.email
  }))

  const activeCount = allEmployees.filter(employee => !employee.isBlacklisted).length
  return (
    <main className="min-h-screen bg-[#f5f7f5] px-4 py-5 text-slate-800 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1480px] space-y-6">
        <Button asChild variant="ghost" className="-ml-3 gap-2 text-slate-600 hover:bg-white hover:text-[#345d27]">
          <Link href="/"><ArrowLeft className="h-4 w-4" />Volver al Panel</Link>
        </Button>
        <header className="relative overflow-hidden rounded-2xl bg-[#203d30] p-5 text-white sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[48px] border-white/5" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#c6ddbc]"><Building2 className="h-4 w-4" />Recursos Humanos</p>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Gestión de personal</h1>
              <p className="mt-3 text-sm leading-relaxed text-green-100/80">Las personas de tu equipo, en un solo lugar. Consulta perfiles, administra su información y registra nuevos colaboradores.</p>
            </div>
            <Button asChild className="h-11 gap-2 bg-white px-5 font-semibold text-[#203d30] shadow-none hover:bg-green-50"><a href="#register-employee"><UserPlus className="h-4 w-4" />Registrar empleado</a></Button>
          </div>
        </header>

        <section aria-label="Resumen del personal" className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {[{ label: 'Personal registrado', value: allEmployees.length, description: 'Total en el directorio', icon: Users, color: 'bg-slate-100 text-slate-600' },
            { label: 'Colaboradores activos', value: activeCount, description: 'Personal fuera de lista negra', icon: UserCheck, color: 'bg-green-100 text-green-800' },
            { label: 'En lista negra', value: allEmployees.length - activeCount, description: 'Conservan su historial', icon: Archive, color: 'bg-amber-100 text-amber-800' }].map(({ label, value, description, icon: Icon, color }) =>
            <div key={label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' + color}><Icon aria-hidden="true" className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{description}</p></div>
            </div>)}
        </section>

        <EmployeesTable initialData={allEmployees} />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5" aria-label="Sincronización de antigüedades">
          <div className="flex items-start gap-3"><span className="rounded-lg bg-blue-50 p-2 text-blue-700"><RefreshCw aria-hidden="true" className="h-5 w-5" /></span><div><h2 className="text-sm font-semibold text-slate-900">Actualización de antigüedades</h2><p className="mt-1 text-xs leading-relaxed text-slate-500">Sincroniza los saldos de vacaciones conforme a la ley y al bono.</p></div></div>
          <form action={async () => { 'use server'; await syncAllBalances() }} className="w-full sm:w-auto">
            <Button variant="outline" type="submit" className="h-auto min-h-11 w-full gap-2 whitespace-normal border-blue-200 px-4 py-2 text-left text-blue-800 hover:bg-blue-50"><RefreshCw className="h-4 w-4 shrink-0" />Sincronizar Antigüedades (Ley + Bono)</Button>
          </form>
        </section>

        <section id="register-employee" aria-label="Registrar empleado" className="grid scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="border-b border-[#dce8d7] bg-[#edf4e9] p-5 sm:p-7 lg:border-b-0 lg:border-r">
            <span className="mb-4 inline-flex rounded-xl bg-white p-3 text-[#3e712c]"><UserPlus className="h-6 w-6" /></span>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#527346]">Nuevo ingreso</p>
            <p className="mt-3 text-xl font-semibold leading-snug text-[#284b22]">Dale la bienvenida a tu equipo</p>
            <p className="mt-3 text-sm leading-relaxed text-[#527346]">Completa los datos del colaborador, asigna a su jefe inmediato y configura su saldo inicial.</p>
            <p className="mt-5 text-xs text-[#527346]">Los campos con * son obligatorios.</p>
          </div>
          <div className="min-w-0 p-5 sm:p-7"><RegisterEmployeeForm possibleBosses={potentialBosses} /></div>
        </section>
      </div>
    </main>
  )
}
