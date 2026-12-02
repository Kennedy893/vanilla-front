import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Check, CheckCircle2, CircleAlert, LoaderCircle, MapPin, PackageCheck, Plus, UserRound } from "lucide-react";
import { QUALITY_CHECK_PAGE_SIZE, useQualityChecks } from "../hooks/useQualityChecks";
import type { EventStatus, QualityResult } from "../types/types";
import QualityCheckModal from "../components/lots/QualityCheckModal";
import { validateQualityCheck } from "../services/lotService";

const STATUS_TABS: { value: EventStatus | undefined; label: string }[] = [
  { value: undefined, label: "Tous" },
  { value: "pending", label: "À valider" },
  { value: "validated", label: "Validés" },
  { value: "rejected", label: "Rejetés" },
  { value: "cancelled", label: "Annulés" },
];

const STATUS_LABELS: Record<EventStatus, string> = {
  pending: "En attente",
  validated: "Validé",
  rejected: "Rejeté",
  cancelled: "Annulé",
};

const STATUS_STYLES: Record<EventStatus, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  validated: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
};

const RESULT_LABELS: Record<QualityResult, string> = {
  passed: "Conforme",
  failed: "Non conforme",
  conditional: "Conditionnel",
};

const RESULT_STYLES: Record<QualityResult, string> = {
  passed: "bg-emerald-50 text-emerald-800",
  failed: "bg-red-50 text-red-700",
  conditional: "bg-amber-50 text-amber-800",
};

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

export default function QualityChecks() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [validatingId, setValidatingId] = useState<number | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState<EventStatus | undefined>(undefined);
  const [result, setResult] = useState<QualityResult | undefined>(undefined);
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const { items, total, statusCounts, loading, error, refresh } = useQualityChecks(status, result, page, order);
  const pageCount = Math.max(1, Math.ceil(total / QUALITY_CHECK_PAGE_SIZE));

  const selectStatus = (nextStatus: EventStatus | undefined) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const selectResult = (nextResult: QualityResult | undefined) => {
    setResult(nextResult);
    setPage(1);
  };

  const countFor = (value: EventStatus | undefined) => {
    if (!statusCounts) return 0;
    if (value) return statusCounts[value] ?? 0;
    return Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
  };

  const canValidate = ["manager", "owner"].includes(
    sessionStorage.getItem("active_organization_role")?.toLowerCase() ?? "",
  );

  const handleValidate = async (checkId: number, lotCode: string) => {
    if (!window.confirm(`Voulez-vous valider le contrôle qualité du lot ${lotCode} ?`)) return;

    setValidationError(null);
    setValidatingId(checkId);
    try {
      await validateQualityCheck(checkId);
      refresh();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : "La validation du contrôle qualité a échoué.");
    } finally {
      setValidatingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Contrôles qualité</h1>
          <p className="mt-1 text-sm text-stone-500">Suivi des contrôles enregistrés sur les lots détenus par votre organisation.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <span className="shrink-0">Trier par date</span>
            <select value={order} onChange={(event) => { setOrder(event.target.value as "asc" | "desc"); setPage(1); }} className="rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/30">
              <option value="desc">Plus récents</option>
              <option value="asc">Plus anciens</option>
            </select>
          </label>
          <button type="button" onClick={() => setIsCreateModalOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"><Plus className="h-4 w-4" />Créer un contrôle</button>
        </div>
      </header>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2" aria-label="Filtrer par statut">
          {STATUS_TABS.map((tab) => (
            <button key={tab.label} type="button" onClick={() => selectStatus(tab.value)} aria-pressed={tab.value === status} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-700/30 ${tab.value === status ? "border-emerald-800 bg-emerald-800 text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"}`}>
              {tab.label}{statusCounts && ` (${countFor(tab.value)})`}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Résultat :</span>
          <div className="flex flex-wrap gap-2">
            {[{ value: undefined, label: "Tous" }, { value: "passed", label: "Conforme" }, { value: "failed", label: "Non conforme" }, { value: "conditional", label: "Conditionnel" }].map((option) => (
              <button key={option.label} type="button" onClick={() => selectResult(option.value as QualityResult | undefined)} aria-pressed={option.value === result} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${option.value === result ? "bg-stone-800 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}>
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Erreur lors du chargement : {error}</p>}
      {validationError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{validationError}</p>}
      {loading && <p className="py-10 text-center text-sm text-stone-500">Chargement des contrôles qualité...</p>}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white py-12 text-center">
          <PackageCheck className="mx-auto h-8 w-8 text-stone-400" />
          <p className="mt-3 font-medium text-stone-700">Aucun contrôle qualité</p>
          <p className="mt-1 text-sm text-stone-500">Les contrôles correspondant aux filtres apparaîtront ici.</p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 text-sm">
                <thead className="bg-stone-50">
                  <tr>{["Lot / événement", "Date", "Résultat", "Mesures", "Lieu et contrôleur", "Validation", ...(canValidate ? ["Action"] : [])].map((title) => <th key={title} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {items.map((check) => (
                    <tr key={check.id} className="align-top transition hover:bg-stone-50">
                      <td className="px-4 py-4">
                        <Link to={`/lots/${check.lot_id}`} className="font-semibold text-emerald-800 hover:text-emerald-950 hover:underline">{check.lot_code}</Link>
                        <p className="mt-1 font-mono text-xs text-stone-500">{check.event_code}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-stone-700"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-stone-400" />{formatDate(check.checked_at)}</span></td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${RESULT_STYLES[check.result]}`}>{RESULT_LABELS[check.result]}</span>
                        {check.comments && <p className="mt-2 max-w-xs whitespace-normal text-xs text-stone-600">{check.comments}</p>}
                      </td>
                      <td className="px-4 py-4 text-stone-700">
                        <p>Classe : <span className="font-medium">{check.grade || "-"}</span></p>
                        <p className="mt-1">Humidité : <span className="font-medium">{check.moisture_percentage ? `${check.moisture_percentage.replace(".", ",")} %` : "-"}</span></p>
                      </td>
                      <td className="px-4 py-4 text-stone-700">
                        <p className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 shrink-0 text-stone-400" />{check.location_name}</p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-stone-500"><UserRound className="h-3.5 w-3.5" />{check.checked_by}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[check.status]}`}>
                          {check.status === "validated" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleAlert className="h-3.5 w-3.5" />}
                          {STATUS_LABELS[check.status]}
                        </span>
                        {check.validated_by && <p className="mt-2 whitespace-nowrap text-xs text-stone-500">Par {check.validated_by}{check.validated_at ? `, le ${formatDate(check.validated_at)}` : ""}</p>}
                      </td>
                      {canValidate && <td className="px-4 py-4">
                        {check.status === "pending" && <button type="button" onClick={() => handleValidate(check.id, check.lot_code)} disabled={validatingId !== null} title="Valider ce contrôle" className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700/30 disabled:cursor-not-allowed disabled:opacity-60">
                          {validatingId === check.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          {validatingId === check.id ? "Validation…" : "Valider"}
                        </button>}
                      </td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50">Précédent</button>
            <span className="text-sm text-stone-600">{total} contrôle{total > 1 ? "s" : ""} · Page {page} / {pageCount}</span>
            <button type="button" disabled={page >= pageCount} onClick={() => setPage(page + 1)} className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50">Suivant</button>
          </div>
        </>
      )}
      {isCreateModalOpen && <QualityCheckModal onClose={() => setIsCreateModalOpen(false)} onCreated={refresh} />}
    </section>
  );
}