'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { EmployeeBlacklistButton } from './employee-blacklist-button'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Search, Filter, X, ArrowUpRight } from 'lucide-react'
import { differenceInMonths } from 'date-fns'

// Tipo de datos que recibimos
type EmployeeData = {
  id: string
  name: string
  employeeNumber: string
  jobTitle: string | null
  entryDate: Date
  isBlacklisted: boolean
  role: string
  boss: { name: string; jobTitle: string | null } | null
  balance: { totalDays: number; usedDays: number; pendingDays: number } | null
}

export function EmployeesTable({ initialData }: { initialData: any[] }) {
  // Conversión segura de fechas
  const data = useMemo(() => {
    return initialData.map(e => ({
      ...e,
      entryDate: new Date(e.entryDate)
    })) as EmployeeData[]
  }, [initialData])

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("active")
  const [roleFilter, setRoleFilter] = useState("ALL")

  // Filtramos los datos en tiempo real
  const filteredEmployees = useMemo(() => {
    return data.filter(emp => {
      const searchLower = searchTerm.toLowerCase()
      
      // Filtro por Texto
      const matchesSearch = 
        emp.name.toLowerCase().includes(searchLower) ||
        emp.employeeNumber.toLowerCase().includes(searchLower) ||
        (emp.jobTitle?.toLowerCase().includes(searchLower) ?? false)

      // Filtro por Rol
      let matchesRole = true
      if (roleFilter !== "ALL") {
        if (roleFilter === "BOSS") {
          const job = emp.jobTitle?.toLowerCase() || ""
          matchesRole = job.includes("gerente") || job.includes("coordinador") || 
                       job.includes("jefe") || job.includes("director")
        } else {
          matchesRole = emp.role === roleFilter
        }
      }

      return matchesSearch && matchesRole && (statusFilter === "all" || (statusFilter === "blacklisted" ? emp.isBlacklisted : !emp.isBlacklisted))
    })
  }, [data, searchTerm, roleFilter, statusFilter])

  // Calcular antigüedad
  const calculateSeniority = (entryDate: Date) => {
    const months = differenceInMonths(new Date(), entryDate)
    const years = Math.floor(months / 12)
    const remainingMonths = months % 12
    
    if (years === 0) return `${remainingMonths}m`
    if (remainingMonths === 0) return `${years}a`
    return `${years}a ${remainingMonths}m`
  }

  const roleLabels: Record<string, string> = { ALL: 'Todos los empleados', BOSS: 'Jefes / Gerentes', HR: 'Recursos Humanos', ADMIN: 'Administradores IT' }
  const availableDays = (emp: EmployeeData) => (emp.balance?.totalDays || 0) - (emp.balance?.usedDays || 0) - (emp.balance?.pendingDays || 0)
  const identity = (emp: EmployeeData) => <div className="flex min-w-0 items-center gap-3">
    <Avatar className="h-10 w-10 shrink-0 rounded-xl"><AvatarFallback className={'rounded-xl text-xs font-semibold ' + (emp.isBlacklisted ? 'bg-slate-200 text-slate-600' : 'bg-[#edf4e9] text-[#345d27]')}>{emp.name.split(' ').map(w => w.charAt(0)).slice(0, 2).join('').toUpperCase()}</AvatarFallback></Avatar>
    <div className="min-w-0"><p className="break-words text-sm font-semibold leading-snug text-slate-900">{emp.name}</p><div className="mt-1 flex flex-wrap items-center gap-1.5"><span className="font-mono text-xs text-slate-500">#{emp.employeeNumber}</span>{emp.role !== 'EMPLOYEE' && <Badge variant="secondary" className="border-0 bg-blue-50 px-1.5 text-[10px] font-medium text-blue-800">{emp.role === 'HR' ? 'RH' : 'Admin'}</Badge>}{emp.isBlacklisted && <Badge className="border-0 bg-slate-700 px-1.5 text-[10px] text-white">Lista negra</Badge>}</div></div>
  </div>
  const balance = (emp: EmployeeData) => <span className={'inline-flex items-baseline gap-1 rounded-lg px-2.5 py-1.5 ' + (availableDays(emp) < 0 ? 'bg-red-50 text-red-700' : availableDays(emp) < 5 ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800')}><strong className="text-base font-semibold">{availableDays(emp)}</strong><span className="text-xs">días</span></span>
  const actions = (emp: EmployeeData) => <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
    <Button asChild size="sm" variant="outline" className="gap-2 border-[#cbdcc3] bg-[#f5f9f2] text-[#345d27] hover:bg-[#e7efdf]"><Link href={`/admin/employees/${emp.id}`}>Ver perfil<ArrowUpRight className="h-3.5 w-3.5" /></Link></Button>
    <EmployeeBlacklistButton employee={emp} />
  </div>
  const hasFilters = roleFilter !== 'ALL' || !!searchTerm || statusFilter !== 'active'

  return <section aria-labelledby="employee-directory-title" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-200 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="employee-directory-title" className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Users className="h-5 w-5 text-[#527346]" />Directorio de personal</h2><p className="mt-1 text-sm text-slate-500">Encuentra a un colaborador y consulta su perfil.</p></div>
        <span aria-live="polite" className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">{filteredEmployees.length} de {data.length} colaboradores</span>
      </div>
      <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_160px_230px]">
        <label className="min-w-0 space-y-1.5"><span className="text-xs font-medium text-slate-600">Buscar colaborador</span><div className="relative"><Search aria-hidden="true" className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" /><Input aria-label="Buscar colaborador" placeholder="Nombre, puesto o número de empleado" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="h-11 rounded-lg border-slate-200 bg-slate-50 pl-9 pr-10 focus-visible:ring-[#527346]" />{searchTerm && <button type="button" aria-label="Borrar búsqueda" onClick={() => setSearchTerm('')} className="absolute right-0 top-0 flex h-11 w-10 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900"><X className="h-4 w-4" /></button>}</div></label>
        <label className="min-w-0 space-y-1.5"><span className="text-xs font-medium text-slate-600">Estado</span><select aria-label="Estado del colaborador" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="block h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus-visible:outline-[#527346]"><option value="active">Activos</option><option value="blacklisted">Lista negra</option><option value="all">Todos</option></select></label>
        <div className="min-w-0 space-y-1.5"><p id="employee-role-label" className="text-xs font-medium text-slate-600">Rol del colaborador</p><Select value={roleFilter} onValueChange={setRoleFilter}><SelectTrigger aria-labelledby="employee-role-label" className="h-11 w-full rounded-lg border-slate-200 bg-slate-50 data-[size=default]:h-11"><span className="flex min-w-0 items-center gap-2 text-slate-700"><Filter className="h-4 w-4 shrink-0" /><SelectValue /></span></SelectTrigger><SelectContent>{Object.entries(roleLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
      </div>
      {hasFilters && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className="text-slate-500">Filtros activos:</span>{statusFilter !== 'active' && <Badge variant="secondary">{statusFilter === 'all' ? 'Todos los estados' : 'Lista negra'}</Badge>}{roleFilter !== 'ALL' && <Badge variant="secondary">{roleLabels[roleFilter]}</Badge>}{searchTerm && <span className="max-w-full break-words rounded-md bg-green-50 px-2 py-1 text-green-800">Búsqueda: {searchTerm}</span>}<Button type="button" variant="ghost" size="sm" onClick={() => { setSearchTerm(''); setRoleFilter('ALL'); setStatusFilter('active') }} className="h-8 gap-1 px-2 text-xs text-slate-600 hover:text-red-700">Limpiar todo<X className="h-3 w-3" /></Button></div>}
    </div>
    {!filteredEmployees.length ? <div role="status" className="flex flex-col items-center gap-3 px-5 py-14 text-center"><span className="rounded-2xl bg-slate-100 p-4"><Search className="h-7 w-7 text-slate-400" /></span><p className="max-w-full break-words font-medium text-slate-700">{searchTerm ? `No se encontraron resultados para “${searchTerm}”` : 'No hay empleados con estos filtros'}</p><p className="text-sm text-slate-500">Intenta ajustar los filtros de búsqueda.</p></div> : <>
      <div className="hidden lg:block"><Table className="min-w-[980px]">
        <TableHeader className="bg-slate-50"><TableRow className="hover:bg-slate-50">
          <TableHead className="w-[28%] py-4 pl-6 text-xs font-semibold text-slate-500">COLABORADOR</TableHead><TableHead className="w-[19%] text-xs font-semibold text-slate-500">PUESTO</TableHead><TableHead className="w-[18%] text-xs font-semibold text-slate-500">REPORTA A</TableHead><TableHead className="text-center text-xs font-semibold text-slate-500">ANTIGÜEDAD</TableHead><TableHead className="text-center text-xs font-semibold text-slate-500">DISPONIBLES</TableHead><TableHead className="pr-6 text-center text-xs font-semibold text-slate-500">ACCIONES</TableHead>
        </TableRow></TableHeader>
        <TableBody>{filteredEmployees.map(emp => <TableRow key={emp.id} className="border-slate-100 transition-colors hover:bg-[#f7faf5]">
          <TableCell className="py-5 pl-6">{identity(emp)}</TableCell><TableCell className="text-sm leading-relaxed text-slate-600">{emp.jobTitle || '—'}</TableCell><TableCell className="text-sm leading-relaxed text-slate-600">{emp.boss?.name || <span className="text-slate-400">Dirección</span>}</TableCell><TableCell className="text-center font-mono text-xs text-slate-600">{calculateSeniority(emp.entryDate)}</TableCell><TableCell className="text-center">{balance(emp)}</TableCell><TableCell className="pr-6">{actions(emp)}</TableCell>
        </TableRow>)}</TableBody>
      </Table></div>
      <ul className="grid gap-3 bg-slate-50/70 p-3 sm:grid-cols-2 sm:p-4 lg:hidden">{filteredEmployees.map(emp => <li key={emp.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">{identity(emp)}<p className="mt-3 break-words text-sm text-slate-600">{emp.jobTitle || 'Sin puesto'}</p><dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs"><div className="col-span-2"><dt className="text-slate-400">Reporta a</dt><dd className="mt-1 break-words text-slate-700">{emp.boss?.name || 'Dirección'}</dd></div><div><dt className="text-slate-400">Antigüedad</dt><dd className="mt-2 font-medium text-slate-700">{calculateSeniority(emp.entryDate)}</dd></div><div><dt className="mb-1 text-slate-400">Disponibles</dt><dd>{balance(emp)}</dd></div></dl><div className="mt-4 border-t border-slate-100 pt-3">{actions(emp)}</div></li>)}</ul>
    </>}
    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 sm:px-6">Mostrando <strong className="font-semibold text-slate-700">{filteredEmployees.length}</strong> de {data.length} empleados</div>
  </section>
}
