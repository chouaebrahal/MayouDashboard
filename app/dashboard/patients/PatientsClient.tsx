// app/patients/PatientsClient.tsx
"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import ConfirmDialog from "@/app/components/ConfirmDialog"
import Select from "@/app/components/Select"
import { Patient } from "@/types/db"
import {
  Search,
  Plus,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit,
  Phone,
  Calendar,
  XCircle,
  AlertCircle,
  Loader2,
  User,
  PhoneCall,
  PhoneOff,
  PhoneIncoming,
  Trash2,
  UserPlus,
  RefreshCw,
  Eye,
  ChevronDown,
  CheckCircle,
} from "lucide-react"

interface PatientsClientProps {
  initialPatients: Patient[]
  pageTitle?: string
  pageDescription?: string
  searchMode?: "patients" | "cas-specifiques"
}

type SortField = "nom" | "prenom" | "created_at" | "date" | "statut_dossier" | "type_de_cas" | "age"
type SortOrder = "asc" | "desc"

const STATUT_DOSSIER_OPTIONS = [
  "Dossier complet",
  "Fichiers manquants",
  "Refus de l'assurance",
  "Accord de l'assurance",
  "Transmis à l'assurance",
  "Dossier en préparation",
  "Dossier déposé",
  "Statut inconnu",
]

const TYPE_CAS_OPTIONS = [
  "Non défini",
  "Chirurgie",
  "Traitement médical",
  "Terminé / ATL réalisé",
  "ATL à faire",
  "Urgence",
  "Consultation",
  "Suivi post-op",
]

const CONTACT_STATUS_OPTIONS = [
  "Contacté",
  "À appeler",
  "N'est pas joignable",
  "Rendez-vous pris",
  "En attente de retour",
]

const statusColors: Record<string, string> = {
  "Dossier complet": "bg-emerald-600 text-white border-emerald-700",
  "Fichiers manquants": "bg-amber-600 text-white border-amber-700",
  "Refus de l'assurance": "bg-rose-700 text-white border-rose-800",
  "Accord de l'assurance": "bg-green-700 text-white border-green-800",
  "Transmis à l'assurance": "bg-blue-700 text-white border-blue-800",
  "Dossier en préparation": "bg-purple-700 text-white border-purple-800",
  "Dossier déposé": "bg-teal-700 text-white border-teal-800",
  "Statut inconnu": "bg-gray-600 text-white border-gray-700",
}

const typeCasColors: Record<string, string> = {
  "Non défini": "bg-slate-600 text-white",
  "Chirurgie": "bg-indigo-700 text-white",
  "Traitement médical": "bg-cyan-700 text-white",
  "Terminé / ATL réalisé": "bg-emerald-700 text-white",
  "ATL à faire": "bg-red-700 text-white",
  "Urgence": "bg-rose-700 text-white",
  "Consultation": "bg-blue-700 text-white",
  "Suivi post-op": "bg-teal-700 text-white",
}

const contactColors: Record<string, string> = {
  "Contacté": "bg-green-700 text-white",
  "À appeler": "bg-yellow-600 text-white",
  "N'est pas joignable": "bg-red-700 text-white",
  "Rendez-vous pris": "bg-purple-700 text-white",
  "En attente de retour": "bg-orange-700 text-white",
}

const EMPTY_FORM: Partial<Patient> = {
  nom: "",
  prenom: "",
  age: null,
  telephone: "",
  date: "",
  type_de_cas: "Non défini",
  cto: false,
  calcification_coronaire: false,
  tavi: false,
  cas_specifique: "",
  contact: "À appeler",
  statut_dossier: "Dossier en préparation",
  pieces_manquantes: "",
  notes: "",
  resultat: "",
  referring_doctor: "",
  video_url: "",
}

export default function PatientsClient({
  initialPatients,
  pageTitle = "Patients",
  pageDescription = "Gérez tous vos patients et leurs dossiers médicaux",
  searchMode = "patients",
}: PatientsClientProps) {
  const router = useRouter()
  const [patients, setPatients] = useState<Patient[]>(initialPatients)
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>(initialPatients)
  const [searchTerm, setSearchTerm] = useState("")
  const [patientSearchTerm, setPatientSearchTerm] = useState("")
  const [specificCaseSearchTerm, setSpecificCaseSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [typeCasFilter, setTypeCasFilter] = useState<string>("")
  const [ctoFilter, setCtoFilter] = useState<string>("")
  const [calcificationFilter, setCalcificationFilter] = useState<string>("")
  const [taviFilter, setTaviFilter] = useState<string>("")
  const [contactFilter, setContactFilter] = useState<string>("")
  const [sortField, setSortField] = useState<SortField>("created_at")
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [loading, setLoading] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // ── Sync with server when cache invalidates ──────────────────────────────────
  useEffect(() => {
    setPatients(initialPatients)
  }, [initialPatients])

  // ── Close dropdowns when clicking outside ──────────────────────────────────
  const dropdownRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!openDropdown) return
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [openDropdown])

  // ── Filter + sort ───────────────────────────────────────────────────────────
  useEffect(() => {
    let filtered = [...patients]
    const normalizeSearch = (value: string | null | undefined) =>
      (value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ")

    if (searchMode === "cas-specifiques") {
      const patientTerm = normalizeSearch(patientSearchTerm)
      const caseTerm = normalizeSearch(specificCaseSearchTerm)
      if (patientTerm) {
        filtered = filtered.filter(
          (p) => {
            const lastName = normalizeSearch(p.nom)
            const firstName = normalizeSearch(p.prenom)
            const fullName = `${firstName} ${lastName}`.trim()
            const reversedName = `${lastName} ${firstName}`.trim()
            return fullName.includes(patientTerm) ||
              reversedName.includes(patientTerm) ||
              normalizeSearch(p.telephone).includes(patientTerm)
          }
        )
      }
      if (caseTerm) {
        filtered = filtered.filter((p) => normalizeSearch(p.cas_specifique).includes(caseTerm))
      }
    } else if (searchTerm) {
      const term = normalizeSearch(searchTerm)
      filtered = filtered.filter(
        (p) => {
          const lastName = normalizeSearch(p.nom)
          const firstName = normalizeSearch(p.prenom)
          const fullName = `${firstName} ${lastName}`.trim()
          const reversedName = `${lastName} ${firstName}`.trim()
          return fullName.includes(term) ||
            reversedName.includes(term) ||
            normalizeSearch(p.telephone).includes(term) ||
            normalizeSearch(p.cas_specifique).includes(term)
        }
      )
    }

    if (statusFilter)  filtered = filtered.filter((p) => p.statut_dossier === statusFilter)
    if (typeCasFilter) filtered = filtered.filter((p) => p.type_de_cas    === typeCasFilter)
    if (contactFilter) filtered = filtered.filter((p) => p.contact === contactFilter)
    if (ctoFilter) filtered = filtered.filter((p) => p.cto === (ctoFilter === "Oui"))
    if (calcificationFilter) filtered = filtered.filter((p) => p.calcification_coronaire === (calcificationFilter === "Oui"))
    if (taviFilter) filtered = filtered.filter((p) => p.tavi === (taviFilter === "Oui"))

    filtered.sort((a, b) => {
      if (sortField === "date" || sortField === "created_at") {
        const dateA = a[sortField] ? new Date(a[sortField]!).getTime() : 0
        const dateB = b[sortField] ? new Date(b[sortField]!).getTime() : 0
        return sortOrder === "asc" ? dateA - dateB : dateB - dateA
      }
      if (sortField === "age") {
        const aVal = a.age ?? 0
        const bVal = b.age ?? 0
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal
      }
      const aVal = String(a[sortField] ?? "").toLowerCase()
      const bVal = String(b[sortField] ?? "").toLowerCase()
      return sortOrder === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
    })

    setFilteredPatients(filtered)
    
    // Only reset page if we're resetting search (which is a major filter change)
    // For dropdown filters and sort changes, keep the current page if valid
    setCurrentPage((prevPage) => {
      const newTotalPages = Math.ceil(filtered.length / itemsPerPage)
      // Only reset to page 1 if current page is now out of bounds
      return prevPage > newTotalPages ? 1 : prevPage
    })
  }, [searchTerm, patientSearchTerm, specificCaseSearchTerm, searchMode, statusFilter, typeCasFilter, contactFilter, ctoFilter, calcificationFilter, taviFilter, sortField, sortOrder, patients])

  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage)
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  // ── Inline status / type / contact changes with optimistic rollback ─────────
  const handleStatusChange = useCallback(async (patientId: string, newStatus: string) => {
    const prev = patients.find((p) => p.id === patientId)?.statut_dossier ?? null
    // Optimistic update
    setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, statut_dossier: newStatus } : p))
    setOpenDropdown(null)

    const { error } = await supabase
      .from("patients")
      .update({ statut_dossier: newStatus })
      .eq("id", patientId)

    if (error) {
      // Rollback
      setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, statut_dossier: prev } : p))
      alert("Erreur lors de la mise à jour: " + error.message)
    } else {
      setSuccessMsg("Statut mis à jour")
      setTimeout(() => setSuccessMsg(null), 2000)
    }
  }, [patients])

  const handleContactChange = useCallback(async (patientId: string, newContact: string) => {
    const prev = patients.find((p) => p.id === patientId)?.contact ?? null
    setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, contact: newContact } : p))
    setOpenDropdown(null)

    const { error } = await supabase
      .from("patients")
      .update({ contact: newContact })
      .eq("id", patientId)

    if (error) {
      setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, contact: prev } : p))
      alert("Erreur lors de la mise à jour: " + error.message)
    } else {
      setSuccessMsg("Contact mis à jour")
      setTimeout(() => setSuccessMsg(null), 2000)
    }
  }, [patients])

  const handleTypeCasChange = useCallback(async (patientId: string, newType: string) => {
    const prev = patients.find((p) => p.id === patientId)?.type_de_cas ?? null
    setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, type_de_cas: newType } : p))
    setOpenDropdown(null)

    const { error } = await supabase
      .from("patients")
      .update({ type_de_cas: newType })
      .eq("id", patientId)

    if (error) {
      setPatients((ps) => ps.map((p) => p.id === patientId ? { ...p, type_de_cas: prev } : p))
      alert("Erreur lors de la mise à jour: " + error.message)
    } else {
      setSuccessMsg("Type de cas mis à jour")
      setTimeout(() => setSuccessMsg(null), 2000)
    }
  }, [patients])

  // ── Add ──────────────────────────────────────────────────────────────────────
  const handleAddPatient = async (submittedData: Partial<Patient>) => {
    if (!submittedData.nom || !submittedData.prenom) {
      alert("Veuillez remplir le nom et le prénom")
      return
    }
    setLoading(true)

    const { data, error } = await supabase
      .from("patients")
      .insert([{
        nom:              submittedData.nom,
        prenom:           submittedData.prenom,
        age:              submittedData.age              || null,
        telephone:        submittedData.telephone        || null,
        date:             submittedData.date             || null,
        type_de_cas:      submittedData.type_de_cas      || "Non défini",
        cto:              submittedData.cto === true,
        calcification_coronaire: submittedData.calcification_coronaire === true,
        tavi: submittedData.tavi === true,
        cas_specifique:   submittedData.cas_specifique   || null,
        contact:          submittedData.contact          || "À appeler",
        statut_dossier:   submittedData.statut_dossier   || "Dossier en préparation",
        pieces_manquantes: submittedData.pieces_manquantes || null,
        notes:            submittedData.notes            || null,
        resultat:         submittedData.resultat         || null,
        referring_doctor: submittedData.referring_doctor || null,
        video_url:        submittedData.video_url        || null,
      }])
      .select()
      .single()

    setLoading(false)

    if (error) {
      alert("Erreur lors de l'ajout: " + error.message)
      return
    }

    // Prepend the new record returned by Supabase (has real id + created_at)
    setPatients((ps) => [data, ...ps])
    setShowAddModal(false)
    setSuccessMsg("Patient ajouté avec succès")
    setTimeout(() => setSuccessMsg(null), 2000)
    
    // Notify every device that activated notifications (doctor + admins),
    // through the FCM "doctors" topic. No database table is needed.
    try {
      const response = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "doctors",
          title: "Nouveau patient ajouté",
          body: `${submittedData.prenom} ${submittedData.nom} a été ajouté au système`,
          data: { link: `/dashboard/patients/${data.id}` },
        }),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        console.error("Notification send failed:", result.error || response.statusText)
      }
    } catch (e) {
      console.error("Failed to send notifications", e)
    }
  }

  // ── Edit ─────────────────────────────────────────────────────────────────────
  const handleEditPatient = async (submittedData: Partial<Patient>) => {
    if (!selectedPatient) return
    setLoading(true)

    const patch = {
      nom:              submittedData.nom              ?? null,
      prenom:           submittedData.prenom           ?? null,
      age:              submittedData.age              ?? null,
      telephone:        submittedData.telephone        || null,
      date:             submittedData.date             || null,
      type_de_cas:      submittedData.type_de_cas      ?? null,
      cto:              submittedData.cto === true,
      calcification_coronaire: submittedData.calcification_coronaire === true,
        tavi: submittedData.tavi === true,
      cas_specifique:   submittedData.cas_specifique   || null,
      contact:          submittedData.contact          ?? null,
      statut_dossier:   submittedData.statut_dossier   ?? null,
      pieces_manquantes: submittedData.pieces_manquantes || null,
      notes:            submittedData.notes            || null,
      resultat:         submittedData.resultat         || null,
      referring_doctor: submittedData.referring_doctor || null,
      video_url:        submittedData.video_url        || null,
    }

    const { error } = await supabase
      .from("patients")
      .update(patch)
      .eq("id", selectedPatient.id)

    setLoading(false)

    if (error) {
      alert("Erreur lors de la modification: " + error.message)
      return
    }

    setPatients((ps) =>
      ps.map((p) => p.id === selectedPatient.id ? { ...p, ...patch } : p)
    )
    setShowEditModal(false)
    setSelectedPatient(null)
    setSuccessMsg("Patient modifié avec succès")
    setTimeout(() => setSuccessMsg(null), 2000)
  }

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDeletePatient = async (patientId: string) => {
    setConfirmDeleteId(patientId)
  }
  const performDeletePatient = async () => {
    if (!confirmDeleteId) return
    const patientId = confirmDeleteId
    setDeletingId(patientId)

    // Optimistic remove
    const backup = [...patients]
    setPatients((ps) => ps.filter((p) => p.id !== patientId))

    const { error } = await supabase.from("patients").delete().eq("id", patientId)

    if (error) {
      setPatients(backup)
      alert("Erreur lors de la suppression: " + error.message)
    } else {
      setSuccessMsg("Patient supprimé")
      setTimeout(() => setSuccessMsg(null), 2000)
    }
    setDeletingId(null)
    setConfirmDeleteId(null)
  }

  const handleViewPatient = (patientId: string) => {
    router.push(`/dashboard/patients/${patientId}`)
  }

  const openEditModal = (patient: Patient) => {
    setSelectedPatient(patient)
    setShowEditModal(true)
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—"
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "2-digit", month: "2-digit", year: "numeric",
    })
  }

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "—"
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    })
  }

  const getContactIcon = (contact: string | null) => {
    switch (contact) {
      case "Contacté":           return <PhoneIncoming size={14} className="text-green-300" />
      case "À appeler":          return <PhoneCall    size={14} className="text-yellow-300" />
      case "N'est pas joignable": return <PhoneOff    size={14} className="text-red-300" />
      default:                   return <Phone        size={14} className="text-gray-300" />
    }
  }

  return (
    <div className="min-h-screen app-background">
      <div className="p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              {pageTitle}
            </h1>
            <p className="text-slate-500 mt-1">
              {pageDescription}
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-700 to-blue-700 text-white rounded-2xl font-medium shadow-lg shadow-cyan-500/30 hover:shadow-xl hover:scale-[1.02] transition-all duration-200"
          >
            <UserPlus size={18} />
            Nouveau patient
          </button>
        </div>

        {/* Success Toast */}
        {successMsg && (
          <div className="fixed top-20 right-8 z-50 flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl shadow-lg animate-fade-in-down">
            <CheckCircle size={16} />
            <span className="text-sm font-medium">{successMsg}</span>
          </div>
        )}

        {/* Confirm delete dialog */}
        <ConfirmDialog
          open={confirmDeleteId !== null}
          title="Supprimer ce patient ?"
          message="Cette action est irréversible. Le patient et toutes ses données seront définitivement supprimés."
          confirmLabel="Supprimer"
          danger
          loading={deletingId !== null}
          onConfirm={performDeletePatient}
          onCancel={() => !deletingId && setConfirmDeleteId(null)}
        />

        {/* Filters Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={searchMode === "cas-specifiques"
                  ? "Rechercher un patient..."
                  : "Rechercher par nom, prénom, téléphone ou cas spécifique..."}
                value={searchMode === "cas-specifiques" ? patientSearchTerm : searchTerm}
                onChange={(e) => searchMode === "cas-specifiques"
                  ? setPatientSearchTerm(e.target.value)
                  : setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition text-slate-900 font-medium placeholder-slate-500"
              />
            </div>
            {searchMode === "cas-specifiques" && (
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-400" />
                <input
                  type="text"
                  placeholder="Rechercher un cas : IVUS, OCT, bifurcation..."
                  value={specificCaseSearchTerm}
                  onChange={(e) => setSpecificCaseSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-violet-50 border border-violet-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition text-slate-900 font-medium placeholder-violet-500"
                />
              </div>
            )}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition ${
                showFilters ? "bg-cyan-100 text-cyan-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <Filter size={16} />
              Filtres
              {(statusFilter || typeCasFilter || contactFilter || ctoFilter || calcificationFilter || taviFilter) && (
                <span className="w-2 h-2 bg-cyan-600 rounded-full"></span>
              )}
            </button>
            <button
              onClick={() => { setStatusFilter(""); setTypeCasFilter(""); setContactFilter(""); setCtoFilter(""); setCalcificationFilter(""); setTaviFilter(""); setSearchTerm(""); setPatientSearchTerm(""); setSpecificCaseSearchTerm("") }}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200 transition"
            >
              <RefreshCw size={16} />
              Réinitialiser
            </button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-100 [&>*]:min-w-0">
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Statut dossier</label>
                <Select
                  value={statusFilter}
                  options={[{ value: "", label: "Tous" }, ...STATUT_DOSSIER_OPTIONS.map((o) => ({ value: o, label: o }))]}
                  onChange={setStatusFilter}
                  size="md"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Type de cas</label>
                <Select
                  value={typeCasFilter}
                  options={[{ value: "", label: "Tous" }, ...TYPE_CAS_OPTIONS.map((o) => ({ value: o, label: o }))]}
                  onChange={setTypeCasFilter}
                  size="md"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Statut contact</label>
                <Select
                  value={contactFilter}
                  options={[{ value: "", label: "Tous" }, ...CONTACT_STATUS_OPTIONS.map((o) => ({ value: o, label: o }))]}
                  onChange={setContactFilter}
                  size="md"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">CTO</label>
                <Select
                  value={ctoFilter}
                  options={[{ value: "", label: "Tous" }, { value: "Oui", label: "Oui" }, { value: "Non", label: "Non" }]}
                  onChange={setCtoFilter}
                  size="md"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Calcification coronaire</label>
                <Select
                  value={calcificationFilter}
                  options={[{ value: "", label: "Tous" }, { value: "Oui", label: "Oui" }, { value: "Non", label: "Non" }]}
                  onChange={setCalcificationFilter}
                  size="md"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">TAVI</label>
                <Select
                  value={taviFilter}
                  options={[{ value: "", label: "Tous" }, { value: "Oui", label: "Oui" }, { value: "Non", label: "Non" }]}
                  onChange={setTaviFilter}
                  size="md"
                />
              </div>
            </div>
          )}
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total patients",      value: patients.length,                                          color: "text-slate-800"  },
            { label: "Dossiers complets",   value: patients.filter((p) => p.statut_dossier === "Dossier complet").length,           color: "text-emerald-700" },
            { label: "En attente",          value: patients.filter((p) => p.statut_dossier === "Dossier en préparation").length,    color: "text-amber-700"  },
            { label: "Chirurgie",           value: patients.filter((p) => p.type_de_cas    === "Chirurgie").length,                 color: "text-indigo-700" },
            { label: "À appeler",           value: patients.filter((p) => p.contact         === "À appeler").length,               color: "text-yellow-700" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        {/* Wrap the whole section in a div we use as the dropdown boundary */}
        <div
          ref={dropdownRef}
          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-100 border-b border-slate-200">
                <tr>
                  {(
                    [
                      { label: "Patient",       field: "nom"           },
                      { label: "Contact",       field: null            },
                      { label: "Type de cas",   field: "type_de_cas"   },
                      { label: "Statut dossier",field: "statut_dossier"},
                      { label: "Contact status",field: null            },
                      { label: "Date intervention", field: "date"          },
                      { label: "Créé le",       field: "created_at"    },
                    ] as { label: string; field: SortField | null }[]
                  ).map(({ label, field }) => (
                    <th
                      key={label}
                      className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {field ? (
                        <button
                          onClick={() => handleSort(field)}
                          className="flex items-center gap-1 hover:text-slate-900"
                        >
                          {label} <ArrowUpDown size={12} />
                        </button>
                      ) : label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="hover:bg-slate-50 transition group cursor-pointer"
                    onClick={() => handleViewPatient(patient.id)}
                  >
                    {/* Patient */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <User size={16} className="text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{patient.nom} {patient.prenom}</p>
                          <p className="text-xs text-slate-400">{patient.age} ans • ID: {patient.id?.slice(0, 8)}</p>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {patient.cto && <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">CTO</span>}
                          {patient.calcification_coronaire && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">CALCIFICATION</span>}
{patient.tavi && <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 text-[10px] font-bold">TAVI</span>}
                          {patient.cas_specifique && <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-700 text-[10px] font-bold">{patient.cas_specifique}</span>}
                        </div>
                      </div>
                    </td>

                    {/* Téléphone */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <a
                          href={`tel:${patient.telephone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm text-slate-700 hover:text-cyan-700 flex items-center gap-1 font-medium"
                        >
                          <Phone size={12} />
                          {patient.telephone || "—"}
                        </a>
                        {patient.referring_doctor && (
                          <p className="text-xs text-slate-400">Dr. {patient.referring_doctor}</p>
                        )}
                      </div>
                    </td>

                    {/* Type de cas */}
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={() => setOpenDropdown(openDropdown === `type-${patient.id}` ? null : `type-${patient.id}`)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${typeCasColors[patient.type_de_cas || "Non défini"]}`}
                        >
                          {patient.type_de_cas || "Non défini"}
                          <ChevronDown size={12} />
                        </button>
                        {openDropdown === `type-${patient.id}` && (
                          <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-20 min-w-[160px]">
                            {TYPE_CAS_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                onClick={() => handleTypeCasChange(patient.id, opt)}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 first:rounded-t-lg last:rounded-b-lg text-slate-800 font-medium"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Statut dossier */}
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={() => setOpenDropdown(openDropdown === `status-${patient.id}` ? null : `status-${patient.id}`)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${statusColors[patient.statut_dossier || "Statut inconnu"]}`}
                        >
                          {patient.statut_dossier || "Statut inconnu"}
                          <ChevronDown size={12} />
                        </button>
                        {openDropdown === `status-${patient.id}` && (
                          <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-20 min-w-[180px]">
                            {STATUT_DOSSIER_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                onClick={() => handleStatusChange(patient.id, opt)}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 first:rounded-t-lg last:rounded-b-lg text-slate-800 font-medium"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Contact status */}
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={() => setOpenDropdown(openDropdown === `contact-${patient.id}` ? null : `contact-${patient.id}`)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${contactColors[patient.contact || "À appeler"]}`}
                        >
                          {getContactIcon(patient.contact)}
                          {patient.contact || "À appeler"}
                          <ChevronDown size={12} />
                        </button>
                        {openDropdown === `contact-${patient.id}` && (
                          <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-20 min-w-[160px]">
                            {CONTACT_STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                onClick={() => handleContactChange(patient.id, opt)}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 first:rounded-t-lg last:rounded-b-lg text-slate-800 font-medium"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Date d'intervention */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <Calendar size={12} className="text-slate-400" />
                        {formatDate(patient.date)}
                      </div>
                    </td>

                    {/* Créé le */}
                    <td className="px-4 py-3">
                      <div className="text-sm text-slate-500">{formatDateTime(patient.created_at)}</div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(patient)}
                          className="p-2 rounded-lg text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 transition"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeletePatient(patient.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        >
                          <Trash2 size={16} />
                        </button>
                        <button
                          onClick={() => handleViewPatient(patient.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredPatients.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle size={48} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">Aucun patient trouvé</p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50">
              <p className="text-sm text-slate-500">
                {filteredPatients.length} patient(s) au total
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="px-3 py-1 text-sm text-slate-600">
                  Page {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAddModal && (
        <PatientModal
          title="Nouveau patient"
          initialData={EMPTY_FORM}
          onSave={handleAddPatient}
          onClose={() => setShowAddModal(false)}
          loading={loading}
        />
      )}

      {showEditModal && selectedPatient && (
        <PatientModal
          title="Modifier le patient"
          initialData={{ ...EMPTY_FORM, ...selectedPatient }}
          onSave={handleEditPatient}
          onClose={() => { setShowEditModal(false); setSelectedPatient(null) }}
          loading={loading}
        />
      )}
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function PatientModal({
  title,
  initialData,
  onSave,
  onClose,
  loading,
}: {
  title: string
  initialData: Partial<Patient>
  onSave: (data: Partial<Patient>) => void
  onClose: () => void
  loading: boolean
}) {
  const [formData, setFormData] = useState<Partial<Patient>>(initialData)
  const [useDob, setUseDob] = useState(false)

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 transition">
            <XCircle size={20} className="text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
            <div>
              <label className="text-sm font-semibold text-slate-700">Nom *</label>
              <input
                type="text"
                value={formData.nom || ""}
                onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition text-slate-800 font-medium placeholder-slate-400"
                placeholder="Dupont"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-700">Prénom *</label>
              <input
                type="text"
                value={formData.prenom || ""}
                onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition text-slate-800 font-medium placeholder-slate-400"
                placeholder="Jean"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Âge</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Par date de naissance</span>
                  <button
                    type="button"
                    onClick={() => setUseDob(!useDob)}
                    className={`w-8 h-4 rounded-full transition-colors relative ${useDob ? "bg-cyan-500" : "bg-slate-300"}`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 bg-white w-3 h-3 rounded-full transition-transform ${useDob ? "translate-x-4" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {useDob ? (
                <div>
                  <input
                    type="date"
                    onChange={(e) => {
                      if (e.target.value) {
                        const age = Math.floor(
                          (Date.now() - new Date(e.target.value).getTime()) /
                          (365.25 * 24 * 60 * 60 * 1000)
                        )
                        setFormData({ ...formData, age })
                      }
                    }}
                    className="app-select mt-1 text-sm max-sm:text-xs"
                  />
                  {formData.age != null && (
                    <p className="text-xs font-semibold text-cyan-700 mt-1.5 ml-1">
                      Âge calculé : {formData.age} ans
                    </p>
                  )}
                </div>
              ) : (
                <input
                  type="number"
                  value={formData.age ?? ""}
                  onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || null })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-slate-800 font-medium placeholder-slate-400"
                  placeholder="35"
                />
              )}
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-700">Téléphone</label>
              <input
                type="tel"
                value={formData.telephone || ""}
                onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-slate-800 font-medium placeholder-slate-400"
                placeholder="06 12 34 56 78"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
            <div>
              <label className="text-sm font-semibold text-slate-700">Date d'intervention</label>
              <input
                type="date"
                value={formData.date || ""}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="app-select mt-1 text-sm max-sm:text-xs"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-700">Médecin référant</label>
              <input
                type="text"
                value={formData.referring_doctor || ""}
                onChange={(e) => setFormData({ ...formData, referring_doctor: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-slate-800 font-medium placeholder-slate-400"
                placeholder="Dr. Martin"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
            <div>
              <label className="text-sm font-semibold text-slate-700">Type de cas</label>
              <Select
                value={formData.type_de_cas || "Non défini"}
                options={TYPE_CAS_OPTIONS}
                onChange={(v) => setFormData({ ...formData, type_de_cas: v })}
                size="md"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-700">Statut dossier</label>
              <Select
                value={formData.statut_dossier || "Dossier en préparation"}
                options={STATUT_DOSSIER_OPTIONS}
                onChange={(v) => setFormData({ ...formData, statut_dossier: v })}
                size="md"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">Statut contact</label>
            <Select
              value={formData.contact || "À appeler"}
              options={CONTACT_STATUS_OPTIONS}
              onChange={(v) => setFormData({ ...formData, contact: v })}
              size="md"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
            <label className="flex items-center gap-3 p-3 bg-rose-50 border border-rose-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={formData.cto === true}
                onChange={(e) => setFormData({ ...formData, cto: e.target.checked })}
                className="h-4 w-4 accent-rose-600"
              />
              <span className="text-sm font-semibold text-rose-800">Lésion CTO</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={formData.calcification_coronaire === true}
                onChange={(e) => setFormData({ ...formData, calcification_coronaire: e.target.checked })}
                className="h-4 w-4 accent-amber-600"
              />
              <span className="text-sm font-semibold text-amber-800">Calcification coronaire</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-sky-50 border border-sky-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={formData.tavi === true}
                onChange={(e) => setFormData({ ...formData, tavi: e.target.checked })}
                className="h-4 w-4 accent-sky-600"
              />
              <span className="text-sm font-semibold text-sky-800">TAVI</span>
            </label>
            <div>
              <label className="text-sm font-semibold text-slate-700">Cas spécifique</label>
              <input
                value={formData.cas_specifique || ""}
                onChange={(e) => setFormData({ ...formData, cas_specifique: e.target.value })}
                placeholder="Ex. IVUS, OCT, bifurcation..."
                className="app-select mt-1 text-sm max-sm:text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">Lien Document / Vidéo</label>
            <input
              type="url"
              value={formData.video_url || ""}
              onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-slate-800 font-medium placeholder-slate-400"
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">Pièces manquantes</label>
            <textarea
              value={formData.pieces_manquantes || ""}
              onChange={(e) => setFormData({ ...formData, pieces_manquantes: e.target.value })}
              rows={2}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none text-slate-800 font-medium placeholder-slate-400"
              placeholder="Carte d'identité, Mutuelle..."
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">Notes</label>
            <textarea
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none text-slate-800 font-medium placeholder-slate-400"
              placeholder="Informations complémentaires..."
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">Résultat</label>
            <textarea
              value={formData.resultat || ""}
              onChange={(e) => setFormData({ ...formData, resultat: e.target.value })}
              rows={2}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none text-slate-800 font-medium placeholder-slate-400"
              placeholder="Résultat des examens..."
            />
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-100 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition"
          >
            Annuler
          </button>
          <button
            onClick={() => onSave(formData)}
            disabled={loading || !formData.nom || !formData.prenom}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-700 to-blue-700 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition flex items-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : "Enregistrer"}
          </button>
        </div>
      </div>
     
    </div>
  )
}