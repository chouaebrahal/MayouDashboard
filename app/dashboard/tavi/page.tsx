import { supabase } from "@/lib/supabaseClient"
import PatientsClient from "../patients/PatientsClient"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function TaviPatientsPage() {
  const { data: patients, error } = await supabase
    .from("patients")
    .select("*")
    .eq("tavi", true)
    .order("created_at", { ascending: false })

  if (error) return <div className="p-8 text-rose-700">Erreur de chargement: {error.message}</div>

  return (
    <PatientsClient
      initialPatients={patients || []}
      pageTitle="Patients TAVI"
      pageDescription="Patients présentant un TAVI (remplacement valvulaire aortique par voie percutanée) à suivre séparément."
    />
  )
}