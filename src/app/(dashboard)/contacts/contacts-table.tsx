'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getInitials, formatDate } from '@/lib/utils'
import {
  Users,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  Pencil,
  MoreHorizontal,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'

// ─── Schema ──────────────────────────────────────────────────────────────────

const contactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  title: z.string().optional(),
  linkedinUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  tags: z.string().optional(),
})

type ContactFormData = z.infer<typeof contactSchema>

// ─── Types ───────────────────────────────────────────────────────────────────

export type ContactRow = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  title: string | null
  linkedinUrl: string | null
  tags: string[]
  createdAt: Date | string
  companies: Array<{ company: { name: string }; isPrimary: boolean }>
}

type PaginatedContacts = {
  data: ContactRow[]
  total: number
  page: number
  totalPages: number
  limit: number
}

export interface ContactsTableProps {
  initialContacts: ContactRow[]
  total: number
  page: number
  limit: number
  search: string
  tag?: string
}

type SortKey = 'name' | 'email' | 'company' | 'title' | 'createdAt'
type SortDir = 'asc' | 'desc'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ChevronsUpDown className="ml-1 h-3 w-3 text-zinc-700" />
  return dir === 'asc'
    ? <ChevronUp className="ml-1 h-3 w-3 text-indigo-400" />
    : <ChevronDown className="ml-1 h-3 w-3 text-indigo-400" />
}

// ─── Form fields component (shared between add/edit) ─────────────────────────

function ContactFormFields({
  register,
  errors,
}: {
  register: ReturnType<typeof useForm<ContactFormData>>['register']
  errors: ReturnType<typeof useForm<ContactFormData>>['formState']['errors']
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-zinc-400">
            First name <span className="text-red-400">*</span>
          </Label>
          <Input
            {...register('firstName')}
            error={errors.firstName?.message}
            className="mt-1 h-9 text-sm"
            placeholder="Jane"
          />
        </div>
        <div>
          <Label className="text-xs text-zinc-400">
            Last name <span className="text-red-400">*</span>
          </Label>
          <Input
            {...register('lastName')}
            error={errors.lastName?.message}
            className="mt-1 h-9 text-sm"
            placeholder="Smith"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs text-zinc-400">Email</Label>
        <Input
          {...register('email')}
          type="email"
          className="mt-1 h-9 text-sm"
          placeholder="jane@startup.com"
        />
        {errors.email && (
          <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-zinc-400">Phone</Label>
          <Input
            {...register('phone')}
            className="mt-1 h-9 text-sm"
            placeholder="+1 555 000 0000"
          />
        </div>
        <div>
          <Label className="text-xs text-zinc-400">Title</Label>
          <Input
            {...register('title')}
            className="mt-1 h-9 text-sm"
            placeholder="CEO"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs text-zinc-400">LinkedIn URL</Label>
        <Input
          {...register('linkedinUrl')}
          className="mt-1 h-9 text-sm"
          placeholder="https://linkedin.com/in/..."
        />
        {errors.linkedinUrl && (
          <p className="mt-1 text-xs text-red-400">{errors.linkedinUrl.message}</p>
        )}
      </div>
      <div>
        <Label className="text-xs text-zinc-400">
          Tags{' '}
          <span className="text-zinc-600 font-normal">(comma-separated)</span>
        </Label>
        <Input
          {...register('tags')}
          className="mt-1 h-9 text-sm"
          placeholder="investor, partner, customer"
        />
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ContactsTable({
  initialContacts,
  total,
  page,
  limit,
  search,
  tag = '',
}: ContactsTableProps) {
  const router = useRouter()
  const qc = useQueryClient()

  // UI state
  const [addOpen, setAddOpen] = useState(false)
  const [editContact, setEditContact] = useState<ContactRow | null>(null)
  const [searchValue, setSearchValue] = useState(search)
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: 'createdAt',
    dir: 'desc',
  })

  // ── TanStack Query ────────────────────────────────────────────────────────

  const queryKey = ['contacts', { search, page, tag }] as const

  const { data, isFetching } = useQuery<PaginatedContacts>({
    queryKey,
    queryFn: async () => {
      const p = new URLSearchParams()
      if (search) p.set('search', search)
      if (tag) p.set('tag', tag)
      p.set('page', String(page))
      p.set('limit', String(limit))
      const res = await fetch(`/api/contacts?${p}`)
      if (!res.ok) throw new Error('Failed to fetch contacts')
      return res.json()
    },
    initialData: {
      data: initialContacts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    },
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })

  const contacts = data?.data ?? initialContacts
  const totalPages = data?.totalPages ?? Math.ceil(total / limit)
  const currentTotal = data?.total ?? total

  // ── Sorting (client-side on current page) ─────────────────────────────────

  const sortedContacts = useMemo(() => {
    return [...contacts].sort((a, b) => {
      if (sort.key === 'createdAt') {
        const diff =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        return sort.dir === 'asc' ? diff : -diff
      }
      let av = ''
      let bv = ''
      switch (sort.key) {
        case 'name':
          av = `${a.firstName} ${a.lastName}`
          bv = `${b.firstName} ${b.lastName}`
          break
        case 'email':
          av = a.email ?? ''
          bv = b.email ?? ''
          break
        case 'company':
          av = a.companies.find((c) => c.isPrimary)?.company.name ?? a.companies[0]?.company.name ?? ''
          bv = b.companies.find((c) => c.isPrimary)?.company.name ?? b.companies[0]?.company.name ?? ''
          break
        case 'title':
          av = a.title ?? ''
          bv = b.title ?? ''
          break
      }
      return sort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
    })
  }, [contacts, sort])

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    )
  }

  // ── Add contact ──────────────────────────────────────────────────────────

  const addForm = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      title: '',
      linkedinUrl: '',
      tags: '',
    },
  })

  const addMutation = useMutation({
    mutationFn: async (formData: ContactFormData) => {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          email: formData.email || undefined,
          linkedinUrl: formData.linkedinUrl || undefined,
          tags: formData.tags
            ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean)
            : [],
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? 'Failed to create contact')
      }
      return res.json()
    },
    onSuccess: () => {
      addForm.reset()
      setAddOpen(false)
      qc.invalidateQueries({ queryKey: ['contacts'] })
      router.refresh()
    },
  })

  // ── Edit contact ─────────────────────────────────────────────────────────

  const editForm = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  })

  const editMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: ContactFormData }) => {
      const res = await fetch(`/api/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          email: formData.email || null,
          linkedinUrl: formData.linkedinUrl || null,
          tags: formData.tags
            ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean)
            : [],
        }),
      })
      if (!res.ok) throw new Error('Failed to update contact')
      return res.json()
    },
    onSuccess: () => {
      setEditContact(null)
      qc.invalidateQueries({ queryKey: ['contacts'] })
      router.refresh()
    },
  })

  const openEdit = (contact: ContactRow) => {
    editForm.reset({
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email ?? '',
      phone: contact.phone ?? '',
      title: contact.title ?? '',
      linkedinUrl: contact.linkedinUrl ?? '',
      tags: contact.tags.join(', '),
    })
    setEditContact(contact)
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  const deleteContact = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return
    await fetch(`/api/contacts/${id}`, { method: 'DELETE' })
    qc.invalidateQueries({ queryKey: ['contacts'] })
    router.refresh()
  }

  // ── Search / pagination ───────────────────────────────────────────────────

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams()
    if (searchValue) p.set('search', searchValue)
    if (tag) p.set('tag', tag)
    router.push(`/contacts?${p}`)
  }

  const goToPage = (p: number) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (tag) params.set('tag', tag)
    params.set('page', String(p))
    router.push(`/contacts?${params}`)
  }

  // ── Sortable header helper ────────────────────────────────────────────────

  const SortableHeader = ({
    col,
    label,
    className = '',
  }: {
    col: SortKey
    label: string
    className?: string
  }) => (
    <button
      onClick={() => toggleSort(col)}
      className={`flex items-center text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors ${className}`}
    >
      {label}
      <SortIcon active={sort.key === col} dir={sort.dir} />
    </button>
  )

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-0 max-w-sm">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search by name or email..."
              className="flex h-9 w-full rounded-md border border-zinc-700 bg-zinc-800 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => { setSearchValue(''); router.push('/contacts') }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>

        {/* Fetch indicator */}
        {isFetching && (
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-indigo-400" />
        )}

        {/* Count hint */}
        {!isFetching && (
          <p className="text-xs text-zinc-600 hidden sm:block">
            {currentTotal.toLocaleString()} contact{currentTotal !== 1 ? 's' : ''}
          </p>
        )}

        {/* Add Contact button */}
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="ml-auto shrink-0">
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Contact</DialogTitle>
              <DialogDescription>
                Add a new contact to your FounderOS workspace.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={addForm.handleSubmit((d) => addMutation.mutate(d))}
              className="mt-1"
            >
              <ContactFormFields
                register={addForm.register}
                errors={addForm.formState.errors}
              />
              {addMutation.error && (
                <p className="mt-3 text-sm text-red-400">
                  {addMutation.error.message}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => { setAddOpen(false); addForm.reset() }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={addMutation.isPending}
                >
                  {addMutation.isPending ? 'Adding...' : 'Add Contact'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tag filter chip */}
      {tag && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-xs text-zinc-500">Filtered by tag:</span>
          <Badge variant="secondary" className="flex items-center gap-1 text-xs">
            {tag}
            <Link href="/contacts">
              <X className="h-2.5 w-2.5 ml-0.5" />
            </Link>
          </Badge>
        </div>
      )}

      {/* Empty state */}
      {sortedContacts.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <div className="mb-4 rounded-full bg-indigo-500/10 p-5">
            <Users className="h-10 w-10 text-indigo-400" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-zinc-200">
            {search ? `No results for "${search}"` : 'Add your first contact'}
          </h3>
          <p className="mb-6 max-w-xs text-sm text-zinc-500">
            {search
              ? 'Try a different search term or clear the search to see all contacts.'
              : 'Contacts are at the center of FounderOS. Add investors, customers, and partners to get started.'}
          </p>
          {!search && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add First Contact
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-zinc-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/50">
                  <th className="px-4 py-3 text-left">
                    <SortableHeader col="name" label="Name" />
                  </th>
                  <th className="px-4 py-3 text-left">
                    <SortableHeader col="email" label="Email" />
                  </th>
                  <th className="hidden px-4 py-3 text-left md:table-cell">
                    <SortableHeader col="company" label="Company" />
                  </th>
                  <th className="hidden px-4 py-3 text-left lg:table-cell">
                    <SortableHeader col="title" label="Title" />
                  </th>
                  <th className="hidden px-4 py-3 text-left xl:table-cell">
                    <span className="text-xs font-medium text-zinc-500">Tags</span>
                  </th>
                  <th className="hidden px-4 py-3 text-left lg:table-cell">
                    <SortableHeader col="createdAt" label="Added" />
                  </th>
                  <th className="w-12 px-2 py-3" />
                </tr>
              </thead>
              <tbody>
                {sortedContacts.map((contact) => {
                  const primaryCompany =
                    contact.companies.find((c) => c.isPrimary) ??
                    contact.companies[0]
                  const fullName = `${contact.firstName} ${contact.lastName}`
                  return (
                    <tr
                      key={contact.id}
                      className="border-b border-zinc-800/50 transition-colors hover:bg-zinc-800/20 last:border-0"
                    >
                      {/* Name */}
                      <td className="px-4 py-3">
                        <Link
                          href={`/contacts/${contact.id}`}
                          className="group flex items-center gap-2.5"
                        >
                          <Avatar className="h-7 w-7 shrink-0">
                            <AvatarFallback className="text-[10px] bg-indigo-500/10 text-indigo-300">
                              {getInitials(fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-zinc-200 group-hover:text-white transition-colors">
                              {fullName}
                            </p>
                          </div>
                        </Link>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3">
                        {contact.email ? (
                          <a
                            href={`mailto:${contact.email}`}
                            className="text-zinc-400 hover:text-indigo-400 transition-colors truncate block max-w-[200px]"
                          >
                            {contact.email}
                          </a>
                        ) : (
                          <span className="text-zinc-700">—</span>
                        )}
                      </td>

                      {/* Company */}
                      <td className="hidden px-4 py-3 md:table-cell">
                        {primaryCompany ? (
                          <span className="text-zinc-300">
                            {primaryCompany.company.name}
                          </span>
                        ) : (
                          <span className="text-zinc-700">—</span>
                        )}
                      </td>

                      {/* Title */}
                      <td className="hidden px-4 py-3 lg:table-cell">
                        {contact.title ? (
                          <span className="text-zinc-400">{contact.title}</span>
                        ) : (
                          <span className="text-zinc-700">—</span>
                        )}
                      </td>

                      {/* Tags */}
                      <td className="hidden px-4 py-3 xl:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {contact.tags.slice(0, 2).map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {tag}
                            </Badge>
                          ))}
                          {contact.tags.length > 2 && (
                            <Badge
                              variant="secondary"
                              className="px-1.5 py-0 text-[10px]"
                            >
                              +{contact.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Added date */}
                      <td className="hidden px-4 py-3 text-xs text-zinc-500 lg:table-cell">
                        {formatDate(contact.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="px-2 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="flex h-7 w-7 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300 focus:outline-none">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Actions</span>
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuLabel className="text-[11px]">
                              {contact.firstName} {contact.lastName}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                              <Link href={`/contacts/${contact.id}`}>
                                <ExternalLink className="h-3.5 w-3.5" />
                                View timeline
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(contact)}>
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => deleteContact(contact.id, fullName)}
                              className="text-red-400 focus:bg-red-500/10 focus:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-zinc-500">
                {Math.min((page - 1) * limit + 1, currentTotal).toLocaleString()}–
                {Math.min(page * limit, currentTotal).toLocaleString()} of{' '}
                {currentTotal.toLocaleString()} contacts
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {Array.from(
                  { length: Math.min(totalPages, 7) },
                  (_, i) => i + 1
                ).map((p) => (
                  <Button
                    key={p}
                    variant={p === page ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => goToPage(p)}
                    className="h-8 w-8 p-0 text-xs"
                  >
                    {p}
                  </Button>
                ))}
                {totalPages > 7 && page < totalPages - 3 && (
                  <span className="px-1 text-xs text-zinc-600">…</span>
                )}
                {totalPages > 7 && (
                  <Button
                    variant={totalPages === page ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => goToPage(totalPages)}
                    className="h-8 w-8 p-0 text-xs"
                  >
                    {totalPages}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Edit dialog ─────────────────────────────────────────────────── */}
      <Dialog
        open={!!editContact}
        onOpenChange={(open) => !open && setEditContact(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
            <DialogDescription>
              Update the details for{' '}
              {editContact
                ? `${editContact.firstName} ${editContact.lastName}`
                : 'this contact'}
              .
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={editForm.handleSubmit((d) =>
              editContact && editMutation.mutate({ id: editContact.id, formData: d })
            )}
            className="mt-1"
          >
            <ContactFormFields
              register={editForm.register}
              errors={editForm.formState.errors}
            />
            {editMutation.error && (
              <p className="mt-3 text-sm text-red-400">
                {editMutation.error.message}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditContact(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={editMutation.isPending}
              >
                {editMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
