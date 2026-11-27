"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import ConfirmDialog from "@/app/components/ConfirmDialog"
import Select from "@/app/components/Select"
import { supabase } from "@/lib/supabaseClient"
import { Patient } from "@/types/db"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Phone,
  Calendar,
  FileText,
  Stethoscope,
  CheckCircle,
  Clock,
  User,
  Video,
  Printer,
  Trash2,
  Loader2,
  Pencil,
  Tag,
  MessageCircle,
  ChevronDown,
} from "lucide-react"

interface PatientDetailsClientProps {
  patient: Patient
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Option lists Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

const STATUT_DOSSIER_OPTIONS = [
  "Dossier complet",
  "Fichiers manquants",
  "Refus de l'assurance",
  "Accord de l'assurance",
  "Transmis ÃƒÂ  l'assurance",
  "Dossier en prÃƒÂ©paration",
  "Dossier dÃƒÂ©posÃƒÂ©",
  "Statut inconnu",
]

const TYPE_CAS_OPTIONS = [
  "Non dÃƒÂ©fini",
  "Chirurgie",
  "Traitement mÃƒÂ©dical",
  "TerminÃƒÂ© / ATL rÃƒÂ©alisÃƒÂ©",
  "ATL ÃƒÂ  faire",
  "Urgence",
  "Consultation",
  "Suivi post-op",
]

const CONTACT_STATUS_OPTIONS = [
  "ContactÃƒÂ©",
  "Ãƒâ‚¬ appeler",
  "N'est pas joignable",
  "Rendez-vous pris",
  "En attente de retour",
]

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Color maps Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

const statusColors: Record<string, string> = {
  "Dossier complet": "bg-emerald-600 text-white",
  "Fichiers manquants": "bg-amber-500 text-white",
  "Refus de l'assurance": "bg-rose-700 text-white",
  "Accord de l'assurance": "bg-green-700 text-white",
  "Transmis ÃƒÂ  l'assurance": "bg-blue-700 text-white",
  "Dossier en prÃƒÂ©paration": "bg-purple-700 text-white",
  "Dossier dÃƒÂ©posÃƒÂ©": "bg-teal-700 text-white",
  "Statut inconnu": "bg-gray-500 text-white",
}

const typeCasColors: Record<string, string> = {
  "Non dÃƒÂ©fini": "bg-slate-500 text-white",
  "Chirurgie": "bg-indigo-700 text-white",
  "Traitement mÃƒÂ©dical": "bg-cyan-700 text-white",
  "TerminÃƒÂ© / ATL rÃƒÂ©alisÃƒÂ©": "bg-emerald-700 text-white",
  "ATL ÃƒÂ  faire": "bg-red-700 text-white",
  "Urgence": "bg-rose-700 text-white",
  "Consultation": "bg-blue-700 text-white",
  "Suivi post-op": "bg-teal-700 text-white",
}

const contactColors: Record<string, string> = {
  "ContactÃƒÂ©": "bg-green-700 text-white",
  "Ãƒâ‚¬ appeler": "bg-yellow-500 text-white",
  "N'est pas joignable": "bg-red-700 text-white",
  "Rendez-vous pris": "bg-purple-700 text-white",
  "En attente de retour": "bg-orange-600 text-white",
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Inline editable text field Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

interface InlineFieldProps {
  value: string | null | undefined
  onChange: (val: string) => void
  multiline?: boolean
  placeholder?: string
  type?: string
  className?: string
}

function InlineField({ value, onChange, multiline, placeholder = "Ã¢â‚¬â€", type = "text", className = "" }: InlineFieldProps) {
  const [editing, setEditing] = useState(false)
  const [local, setLocal] = useState(value ?? "")
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null)

  useEffect(() => { setLocal(value ?? "") }, [value])

  const commit = () => {
    onChange(local)
    setEditing(false)
    ref.current?.blur()
  }

  const commitAndFocusNext = (e: React.KeyboardEvent) => {
    e.preventDefault()
    commit()
  }

  const cancel = () => {
    setLocal(value ?? "")
    setEditing(false)
  }

  useEffect(() => {
    if (editing && ref.current) ref.current.focus()
  }, [editing])

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`group relative w-full text-left rounded-lg px-2 py-1.5 -mx-2 hover:bg-cyan-50 transition-colors duration-150 ${className}`}
      >
        <span className={value ? "text-slate-700 font-medium break-words" : "text-slate-400 italic"}>
          {value || placeholder}
        </span>
        <span className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Pencil size={12} className="text-cyan-500" />
        </span>
      </button>
    )
  }

  const sharedProps = {
    ref: ref as any,
    value: local,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setLocal(e.target.value),
    onBlur: commit,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !multiline) { commitAndFocusNext(e) }
      if (e.key === "Enter" && multiline && (e.ctrlKey || e.metaKey)) { commitAndFocusNext(e) }
      if (e.key === "Escape") cancel()
    },
    className: `w-full px-3 py-2 rounded-lg border border-cyan-400 bg-cyan-50/60 text-slate-800 font-medium
      focus:outline-none focus:ring-2 focus:ring-cyan-400/40 shadow-sm transition-all text-sm resize-none`,
  }

  return multiline ? (
    <textarea {...sharedProps} rows={4} />
  ) : (
    <input {...sharedProps} type={type} />
  )
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Colored select (instant save, always visible) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

interface ColorSelectProps {
  value: string
  options: string[]
  colors: Record<string, string>
  onChange: (val: string) => void
  disabled?: boolean
}

function ColorSelect({ value, options, colors, onChange, disabled }: ColorSelectProps) {
  const color = colors[value] ?? "bg-slate-500 text-white"
  return (
    <Select
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      variant="colored"
      triggerClassName={color}
      size="sm"
      className="w-full"
    />
  )
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ InfoRow Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function InfoRow({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-slate-100 last:border-0 group">
      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300 shrink-0 mt-0.5 group-hover:bg-cyan-50 group-hover:text-cyan-500 transition-colors">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">{label}</p>
        {children}
      </div>
    </div>
  )
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Main component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

export default function PatientDetailsClient({ patient: initialPatient }: PatientDetailsClientProps) {
  const router = useRouter()
  const [patient, setPatient] = useState<Patient>(initialPatient)
  const [dirty, setDirty] = useState<Partial<Patient>>({})   // only changed fields
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const successTimer = useRef<NodeJS.Timeout | null>(null)

  const isDirty = Object.keys(dirty).length > 0

  // Merge live patient view with pending dirty changes
  const live = { ...patient, ...dirty } as Patient

  const initials = `${(live.prenom?.trim()?.[0] ?? "")}${(live.nom?.trim()?.[0] ?? "")}`.toUpperCase()

  const patch = useCallback((field: keyof Patient, value: unknown) => {
    setDirty((prev) => {
      // If value equals original, remove from dirty
      if (value === (patient as any)[field]) {
        const next = { ...prev }
        delete next[field]
        return next
      }
      return { ...prev, [field]: value }
    })
  }, [patient])

  const handleSave = async () => {
    if (!isDirty) return
    setSaving(true)
    const { error } = await supabase.from("patients").update(dirty).eq("id", patient.id)
    if (!error) {
      setPatient((prev) => ({ ...prev, ...dirty }))
      setDirty({})
      setSaveSuccess(true)
      if (successTimer.current) clearTimeout(successTimer.current)
      successTimer.current = setTimeout(() => setSaveSuccess(false), 3000)
      router.refresh()
    } else {
      alert("Erreur lors de la sauvegarde: " + error.message)
    }
    setSaving(false)
  }

  const handleDiscard = () => setDirty({})

  // Ã¢â€â‚¬Ã¢â€â‚¬ Keyboard shortcuts Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (!mod) return
      const tag = (e.target as HTMLElement).tagName
      const isInField = tag === "INPUT" || tag === "TEXTAREA"
      // Ctrl+Enter outside a field Ã¢â€ â€™ save
      if (e.key === "Enter" && isDirty && !saving && !isInField) {
        e.preventDefault()
        handleSave()
      }
      // Ctrl+Z outside a field Ã¢â€ â€™ discard
      if (e.key === "z" && isDirty && !isInField) {
        e.preventDefault()
        handleDiscard()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isDirty, saving, dirty])

  // Instant-save for badge-selects (also marks dirty so user can batch if desired)
  const handleInstantField = async (field: keyof Patient, value: unknown) => {
    patch(field, value)
    // Optimistically update live view immediately
    setPatient((prev) => ({ ...prev, [field]: value }))
    // Persist right away for these quick-action selects
    await supabase.from("patients").update({ [field]: value }).eq("id", patient.id)
    // Remove from dirty (already persisted)
    setDirty((prev) => { const n = { ...prev }; delete n[field]; return n })
    router.refresh()
  }

  const handleDelete = () => setConfirmOpen(true)
  const performDelete = async () => {
    setDeleting(true)
    const { error } = await supabase.from("patients").delete().eq("id", patient.id)
    if (!error) {
      setConfirmOpen(false)
      router.push("/dashboard/patients")
      router.refresh()
    } else {
      alert("Erreur lors de la suppression: " + error.message)
      setDeleting(false)
    }
  }

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "Ã¢â‚¬â€"

  const formatDateTime = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Ã¢â‚¬â€"

  const handlePrintPdf = () => {
    const doc = new jsPDF()
    doc.setFontSize(24); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 41, 59)
    doc.text("Dossier Patient", 14, 22)
    doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(100, 116, 139)
    doc.text("ClinicFlow", 14, 28)
    doc.setLineWidth(0.5); doc.setDrawColor(226, 232, 240); doc.line(14, 32, 196, 32)
    doc.setFontSize(16); doc.setFont("helvetica", "bold"); doc.setTextColor(15, 23, 42)
    doc.text(`${live.nom} ${live.prenom}`, 14, 42)
    doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(100, 116, 139)
    doc.text(`ID: ${live.id}`, 14, 48)
    doc.text(`CrÃƒÂ©ÃƒÂ© le: ${formatDateTime(live.created_at)}`, 14, 53)

    autoTable(doc, {
      startY: 62,
      head: [],
      body: [
        ["Ãƒâ€šge", live.age ? `${live.age} ans` : "Ã¢â‚¬â€"],
        ["TÃƒÂ©lÃƒÂ©phone", live.telephone || "Ã¢â‚¬â€"],
        ["Date d'intervention", formatDate(live.date)],
        ["MÃƒÂ©decin rÃƒÂ©fÃƒÂ©rant", live.referring_doctor || "Ã¢â‚¬â€"],
        ["Type de cas", live.type_de_cas || "Ã¢â‚¬â€"],
        ["CTO", live.cto ? "Oui" : "Non"],
        ["Calcification coronaire", live.calcification_coronaire ? "Oui" : "Non"],
         ["TAVI", live.tavi ? "Oui" : "Non"],
        ["Cas spÃƒÂ©cifique", live.cas_specifique || "Ã¢â‚¬â€"],
        ["Statut du dossier", live.statut_dossier || "Ã¢â‚¬â€"],
        ["Statut de contact", live.contact || "Ã¢â‚¬â€"],
      ],
      theme: "plain",
      styles: { fontSize: 10, cellPadding: 4, textColor: [51, 65, 85] },
      columnStyles: {
        0: { fontStyle: "bold", textColor: [15, 23, 42], cellWidth: 50 },
        1: { textColor: [71, 85, 105] },
      },
    })

    const finalY = (doc as any).lastAutoTable.finalY || 62
    let y = finalY + 15

    const addSection = (title: string, content: string | null | undefined) => {
      if (!content?.trim()) return
      if (y > 260) { doc.addPage(); y = 20 }
      doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.setTextColor(15, 23, 42)
      doc.text(title.toUpperCase(), 14, y)
      doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.5); doc.line(14, y + 2, 80, y + 2)
      y += 8
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(71, 85, 105)
      const lines = doc.splitTextToSize(content, 180)
      doc.text(lines, 14, y)
      y += lines.length * 5 + 12
    }

    addSection("PiÃƒÂ¨ces Manquantes", live.pieces_manquantes)
    addSection("Notes MÃƒÂ©dicales", live.notes)
    addSection("RÃƒÂ©sultat", live.resultat)

    const pageCount = (doc as any).internal.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setFontSize(8); doc.setTextColor(148, 163, 184)
      doc.text(
        `ClinicFlow Ã¢â‚¬â€ ImprimÃƒÂ© le ${new Date().toLocaleDateString("fr-FR")} Ã¢â‚¬â€ Page ${i} sur ${pageCount}`,
        doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: "center" }
      )
    }

    doc.save(`dossier_patient_${live.nom?.replace(/\s+/g, "_") || "Inconnu"}_${live.prenom?.replace(/\s+/g, "_") || "Inconnu"}.pdf`)
  }

  return (
    <div className="min-h-dvh app-background">

      {/* Ã¢â€â‚¬Ã¢â€â‚¬ Sticky top action bar Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3 lg:px-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all duration-150 shrink-0"
          >
            <ArrowLeft size={18} />
            <span className="hidden sm:inline">Retour</span>
          </button>

          {/* Save / discard Ã¢â‚¬â€ only appears while there are unsaved changes */}
          <div className={`flex items-center gap-2 flex-wrap justify-center transition-all duration-300 ${isDirty ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <span className="hidden sm:inline">Modifications non enregistrÃƒÂ©es</span>
            </span>
            <button
              onClick={handleDiscard}
              disabled={saving}
              title="Annuler les modifications (Ctrl + Z)"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shadow-sm transition disabled:opacity-50"
            >
              <RotateCcw size={12} />
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              title="Enregistrer (Ctrl + EntrÃƒÂ©e)"
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-60"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              {saving ? "EnregistrementÃ¢â‚¬Â¦" : "Enregistrer"}
            </button>
          </div>

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 transition-all duration-150 shadow-sm disabled:opacity-60 shrink-0"
          >
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
            <span className="hidden sm:inline">Supprimer</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-3 pb-16 pt-4 sm:px-5 sm:pt-6 lg:px-6">

        {/* Ã¢â€â‚¬Ã¢â€â‚¬ Grid Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Ã¢â€â‚¬Ã¢â€â‚¬ LEFT: 2/3 Ã¢â€â‚¬Ã¢â€â‚¬ */}
          <div className="lg:col-span-2 space-y-6">

            {/* Header card */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-4 sm:px-6 sm:py-5">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 text-base font-bold text-white backdrop-blur-sm sm:h-16 sm:w-16 sm:rounded-2xl sm:text-lg">
                    {initials || <User size={28} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    {/* Nom + PrÃƒÂ©nom inline editable in header */}
                    <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
                      <input
                        defaultValue={live.nom ?? ""}
                        onBlur={(e) => patch("nom", e.target.value)}
                        placeholder="Nom"
                        className="min-w-0 max-w-full flex-1 border-b border-white/40 bg-transparent pb-0.5 text-lg font-bold text-white placeholder-white/70 transition-colors focus:border-white focus:outline-none sm:min-w-[110px] sm:max-w-[220px] sm:text-xl"
                      />
                      <input
                        defaultValue={live.prenom ?? ""}
                        onBlur={(e) => patch("prenom", e.target.value)}
                        placeholder="PrÃƒÂ©nom"
                        className="min-w-0 max-w-full flex-1 border-b border-white/40 bg-transparent pb-0.5 text-lg font-bold text-white placeholder-white/70 transition-colors focus:border-white focus:outline-none sm:min-w-[110px] sm:max-w-[220px] sm:text-xl"
                      />
                    </div>
                    <p className="text-cyan-100 text-sm mt-1.5">ID: {live.id?.slice(0, 8)}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-6 px-4 py-4 sm:grid-cols-2 sm:p-6">
                <InfoRow label="Ãƒâ€šge" icon={<User size={15} />}>
                  <InlineField
                    value={live.age?.toString() ?? ""}
                    onChange={(v) => patch("age", v ? parseInt(v) : null)}
                    type="number"
                    placeholder="Non renseignÃƒÂ©"
                  />
                </InfoRow>
                <InfoRow label="TÃƒÂ©lÃƒÂ©phone" icon={<Phone size={15} />}>
                  <InlineField
                    value={live.telephone}
                    onChange={(v) => patch("telephone", v)}
                    type="tel"
                    placeholder="Non renseignÃƒÂ©"
                  />
                </InfoRow>
                <InfoRow label="Date d'intervention" icon={<Calendar size={15} />}>
                  <InlineField
                    value={live.date ?? ""}
                    onChange={(v) => patch("date", v)}
                    type="date"
                    placeholder="Ã¢â‚¬â€"
                  />
                </InfoRow>
                <InfoRow label="MÃƒÂ©decin rÃƒÂ©fÃƒÂ©rant" icon={<Stethoscope size={15} />}>
                  <InlineField
                    value={live.referring_doctor}
                    onChange={(v) => patch("referring_doctor", v)}
                    placeholder="Non renseignÃƒÂ©"
                  />
                </InfoRow>
                <InfoRow label="CrÃƒÂ©ÃƒÂ© le" icon={<Clock size={15} />}>
                  <span className="text-slate-600 text-sm font-medium">{formatDateTime(live.created_at)}</span>
                </InfoRow>
              </div>
            </div>

            {/* Classification & suivi Ã¢â‚¬â€ all badges grouped in one consistent card */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <Tag size={17} className="text-indigo-600" />
                <h2 className="font-semibold text-slate-800">Classification &amp; suivi</h2>
              </div>
              <div className="classification-grid">
                {[
                  { label: "Type de cas", field: "type_de_cas" as keyof Patient, options: TYPE_CAS_OPTIONS, colors: typeCasColors, fallback: "Non dÃƒÂ©fini" },
                  { label: "Statut dossier", field: "statut_dossier" as keyof Patient, options: STATUT_DOSSIER_OPTIONS, colors: statusColors, fallback: "Statut inconnu" },
                  { label: "Statut contact", field: "contact" as keyof Patient, options: CONTACT_STATUS_OPTIONS, colors: contactColors, fallback: "Ãƒâ‚¬ appeler" },
                ].map(({ label, field, options, colors, fallback }) => (
                  <div key={field} className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 flex flex-col">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{label}</p>
                    <ColorSelect
                      value={(live[field] as string) || fallback}
                      options={options}
                      colors={colors}
                      onChange={(v) => handleInstantField(field, v)}
                    />
                  </div>
                ))}

                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 flex flex-col">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">CTO</p>
                  <button
                    type="button"
                    onClick={() => handleInstantField("cto", !live.cto)}
                    className={`w-full h-10 flex items-center justify-between gap-2 px-3 rounded-lg text-sm font-semibold shadow-sm transition-colors ${
                      live.cto ? "bg-rose-700 text-white" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <span>{live.cto ? "LÃƒÂ©sion CTO" : "Pas de CTO"}</span>
                    <span className={`w-8 h-4 rounded-full relative shrink-0 transition-colors ${live.cto ? "bg-white/30" : "bg-white"}`}>
                      <span
                        className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform ${
                          live.cto ? "translate-x-4 bg-white" : "bg-slate-400"
                        }`}
                      />
                    </span>
                  </button>
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 flex flex-col">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Calcification</p>
                  <button
                    type="button"
                    onClick={() => handleInstantField("calcification_coronaire", !live.calcification_coronaire)}
                    className={`w-full h-10 flex items-center justify-between gap-2 px-3 rounded-lg text-sm font-semibold shadow-sm transition-colors ${
                      live.calcification_coronaire ? "bg-amber-600 text-white" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <span>{live.calcification_coronaire ? "Il y a une calcification" : "Aucune calcification"}</span>
                    <span className={`w-8 h-4 rounded-full relative shrink-0 transition-colors ${live.calcification_coronaire ? "bg-white/30" : "bg-white"}`}>
                      <span
                        className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform ${
                          live.calcification_coronaire ? "translate-x-4 bg-white" : "bg-slate-400"
                        }`}
                      />
                    </span>
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 flex flex-col">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">TAVI</p>
                  <button
                    type="button"
                    onClick={() => handleInstantField("tavi", !live.tavi)}
                    className={`w-full h-10 flex items-center justify-between gap-2 px-3 rounded-lg text-sm font-semibold shadow-sm transition-colors ${
                      live.tavi ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <span>{live.tavi ? "TAVI réalisé" : "Pas de TAVI"}</span>
                    <span className={`w-8 h-4 rounded-full relative shrink-0 transition-colors ${live.tavi ? "bg-white/30" : "bg-white"}`}>
                      <span
                        className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform ${
                          live.tavi ? "translate-x-4 bg-white" : "bg-slate-400"
                        }`}
                      />
                    </span>
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 flex flex-col">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">TAVI</p>
                  <button
                    type="button"
                    onClick={() => handleInstantField("tavi", !live.tavi)}
                    className={`w-full h-10 flex items-center justify-between gap-2 px-3 rounded-lg text-sm font-semibold shadow-sm transition-colors ${
                      live.tavi ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <span>{live.tavi ? "TAVI rÃƒÂ©alisÃƒÂ©" : "Pas de TAVI"}</span>
                    <span className={`w-8 h-4 rounded-full relative shrink-0 transition-colors ${live.tavi ? "bg-white/30" : "bg-white"}`}>
                      <span
                        className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform ${
                          live.tavi ? "translate-x-4 bg-white" : "bg-slate-400"
                        }`}
                      />
                    </span>
                  </button>
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3.5 sm:col-span-2 lg:col-span-3">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Cas spÃƒÂ©cifique</p>
                  <InlineField
                    value={live.cas_specifique || ""}
                    onChange={(value) => patch("cas_specifique", value || null)}
                    placeholder="Ex. IVUS, OCT, bifurcation..."
                  />
                </div>
              </div>
            </div>

            {/* Text sections */}
            {[
              { title: "PiÃƒÂ¨ces manquantes", icon: <FileText size={17} className="text-amber-500" />, field: "pieces_manquantes" as keyof Patient, placeholder: "Aucune piÃƒÂ¨ce manquante signalÃƒÂ©e" },
              { title: "Notes mÃƒÂ©dicales", icon: <FileText size={17} className="text-cyan-600" />, field: "notes" as keyof Patient, placeholder: "Aucune note" },
              { title: "RÃƒÂ©sultat", icon: <CheckCircle size={17} className="text-emerald-600" />, field: "resultat" as keyof Patient, placeholder: "Aucun rÃƒÂ©sultat enregistrÃƒÂ©" },
            ].map(({ title, icon, field, placeholder }) => (
              <div key={field} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                  {icon}
                  <h2 className="font-semibold text-slate-800">{title}</h2>
                </div>
                <div className="p-4 sm:p-5">
                  <InlineField
                    value={live[field] as string}
                    onChange={(v) => patch(field, v)}
                    multiline
                    placeholder={placeholder}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Ã¢â€â‚¬Ã¢â€â‚¬ RIGHT: 1/3 Ã¢â€â‚¬Ã¢â€â‚¬ */}
          <div className="space-y-6">

            {/* Video/doc */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <Video size={17} className="text-purple-600" />
                <h2 className="font-semibold text-slate-800">VidÃƒÂ©o / Document</h2>
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                <InlineField
                  value={live.video_url}
                  onChange={(v) => patch("video_url", v)}
                  placeholder="Coller un lien URLÃ¢â‚¬Â¦"
                />
                {live.video_url && (
                  <a
                    href={live.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-cyan-600 hover:text-cyan-700 font-medium"
                  >
                    <Video size={14} />
                    Ouvrir le document
                  </a>
                )}
              </div>
            </div>

            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="font-semibold text-slate-800">Actions rapides</h2>
              </div>
              <div className="space-y-2 p-3 sm:p-4">
                <button
                  onClick={() => { window.location.href = `tel:${live.telephone}` }}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl text-slate-700 hover:bg-green-50 hover:text-green-700 transition-all duration-150 text-sm font-medium"
                >
                  <span className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                    <Phone size={15} className="text-green-600" />
                  </span>
                  Appeler le patient
                </button>
                {live.telephone && (
                  <button
                    onClick={() => { 
                      const msg = encodeURIComponent(`Bonjour ${live.prenom} ${live.nom}, concernant votre dossier mÃƒÂ©dical - Clinique Les Babors. Veuillez nous contacter pour finaliser votre dossier.`)
                      window.open(`https://wa.me/${live.telephone!.replace(/\s+/g, '').replace(/^\+/, '')}?text=${msg}`, '_blank')
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-all duration-150 text-sm font-medium"
                  >
                    <span className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                      <MessageCircle size={15} className="text-emerald-600" />
                    </span>
                    Envoyer message WhatsApp
                  </button>
                )}
                <button
                  onClick={() => { navigator.clipboard.writeText(live.id || ""); setCopySuccess(true); setTimeout(() => setCopySuccess(false), 2000) }}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-all duration-150 text-sm font-medium"
                >
                  <span className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                    <FileText size={15} className="text-blue-600" />
                  </span>
                  Copier l'ID patient
                </button>
                <button
                  onClick={handlePrintPdf}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-all duration-150 text-sm font-medium"
                >
                  <span className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center shrink-0">
                    <Printer size={15} className="text-purple-600" />
                  </span>
                  Imprimer le dossier
                </button>
              </div>
            </div>

            {/* Doctor card Ã¢â‚¬â€ intentionally dark in both themes, so it uses
                fixed colors instead of theme-mapped slate tokens (which flip
                to near-white in dark mode). */}
            <div className="rounded-2xl bg-gradient-to-br from-[#1f2937] to-[#374151] p-5 text-white shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Stethoscope size={20} className="opacity-80" />
              </div>
              <h3 className="text-lg font-semibold leading-tight">Dr. Abdelhamid Mayou</h3>
              <p className="mt-1 text-sm text-white/70">MÃƒÂ©decin traitant</p>
              <div className="mt-4 border-t border-white/15 pt-4">
                <p className="flex items-center gap-1.5 text-xs text-white/60">
                  <Clock size={11} />
                  CrÃƒÂ©ÃƒÂ© le
                </p>
                <p className="mt-0.5 text-sm text-white/90">{formatDateTime(live.created_at)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ã¢â€â‚¬Ã¢â€â‚¬ Confirm delete dialog Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer ce patient ?"
        message="Cette action est irrÃƒÂ©versible. Le dossier et toutes ses donnÃƒÂ©es seront dÃƒÂ©finitivement supprimÃƒÂ©s."
        confirmLabel="Supprimer"
        danger
        loading={deleting}
        onConfirm={performDelete}
        onCancel={() => !deleting && setConfirmOpen(false)}
      />

      {/* Ã¢â€â‚¬Ã¢â€â‚¬ Copy ID toast Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div
        className={`fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-2xl bg-slate-800 px-4 py-3 text-white shadow-xl transition-all duration-500 sm:bottom-[5.5rem] sm:right-6 sm:max-w-sm sm:px-5
          ${copySuccess ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-4 opacity-0"}`}
      >
        <CheckCircle size={18} />
        <span className="text-sm font-semibold">ID patient copiÃƒÂ©</span>
      </div>
      <div
        className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-3 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-3 text-white shadow-xl transition-all duration-500 sm:bottom-6 sm:right-6 sm:max-w-sm sm:px-5
          ${saveSuccess ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-4 opacity-0"}`}
      >
        <CheckCircle size={18} />
        <span className="text-sm font-semibold">Dossier enregistrÃƒÂ© avec succÃƒÂ¨s</span>
      </div>
    </div>
  )
}