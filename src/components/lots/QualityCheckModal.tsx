import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { createQualityCheck, getLots } from "../../services/lotService";
import type { LotListItem, QualityResult } from "../../types/types";

const inputClass = "block w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-stone-900 placeholder-stone-400 transition focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/30 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500";
const labelClass = "mb-1.5 block text-sm font-medium text-stone-700";

type QualityCheckModalProps = {
	onClose: () => void;
	onCreated: () => void;
};

const today = () => {
	const date = new Date();
	date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
	return date.toISOString().slice(0, 10);
};

export default function QualityCheckModal({ onClose, onCreated }: QualityCheckModalProps) {
	const [lots, setLots] = useState<LotListItem[]>([]);
	const [loadingLots, setLoadingLots] = useState(true);
	const [loadingError, setLoadingError] = useState<string | null>(null);
	const [lotId, setLotId] = useState("");
	const [checkedDate, setCheckedDate] = useState(today);
	const [result, setResult] = useState<QualityResult>("passed");
	const [grade, setGrade] = useState("");
	const [moisture, setMoisture] = useState("");
	const [comments, setComments] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		Promise.all([
			getLots({ status: "available", limit: 100 }),
			getLots({ status: "blocked", limit: 100 }),
		])
			.then(([available, blocked]) => {
				if (!cancelled) setLots([...available.items, ...blocked.items]);
			})
			.catch((err: unknown) => {
				if (!cancelled) setLoadingError(err instanceof Error ? err.message : "Impossible de charger les lots.");
			})
			.finally(() => {
				if (!cancelled) setLoadingLots(false);
			});
		return () => { cancelled = true; };
	}, []);

	const handleClose = () => {
		if (!submitting) onClose();
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		if (result !== "passed" && !comments.trim()) {
			setError("Un commentaire est obligatoire pour un résultat non conforme ou conditionnel.");
			return;
		}
		setSubmitting(true);
		try {
			await createQualityCheck(Number(lotId), {
				checked_date: checkedDate,
				moisture_percentage: moisture.trim() ? Number(moisture) : null,
				grade: grade.trim() || null,
				result,
				comments: comments.trim() || null,
			});
			onCreated();
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "La création du contrôle qualité a échoué.");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/30 p-4 backdrop-blur-sm sm:items-center" onClick={handleClose}>
			<div role="dialog" aria-modal="true" aria-labelledby="quality-check-title" className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-stone-200" onClick={(event) => event.stopPropagation()}>
				<div className="flex items-start justify-between border-b border-stone-200 px-6 py-5">
					<div>
						<h2 id="quality-check-title" className="text-lg font-semibold text-stone-900">Créer un contrôle qualité</h2>
						<p className="mt-0.5 text-sm text-stone-500">Le contrôle sera créé en attente de validation.</p>
					</div>
					<button type="button" onClick={handleClose} disabled={submitting} aria-label="Fermer" className="-mr-2 rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-600 disabled:opacity-50"><X className="h-5 w-5" /></button>
				</div>

				<form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
					<div className="space-y-5 overflow-y-auto px-6 py-5">
						<div>
							<label htmlFor="quality-lot" className={labelClass}>Lot</label>
							<select id="quality-lot" required autoFocus value={lotId} disabled={loadingLots || submitting || Boolean(loadingError)} onChange={(event) => setLotId(event.target.value)} className={inputClass}>
								<option value="" disabled>{loadingLots ? "Chargement des lots…" : "Sélectionner un lot…"}</option>
								{lots.map((lot) => <option key={lot.id} value={lot.id}>{lot.lot_code} · {lot.status === "blocked" ? "Bloqué" : "Disponible"}</option>)}
							</select>
							{loadingError && <p role="alert" className="mt-2 text-sm text-red-700">{loadingError}</p>}
							{!loadingLots && !loadingError && lots.length === 0 && <p className="mt-2 text-sm text-stone-500">Aucun lot disponible pour un contrôle qualité.</p>}
						</div>

						<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
							<div>
								<label htmlFor="quality-date" className={labelClass}>Date du contrôle</label>
								<input id="quality-date" type="date" required max={today()} value={checkedDate} disabled={submitting} onChange={(event) => setCheckedDate(event.target.value)} className={inputClass} />
							</div>
							<div>
								<label htmlFor="quality-result" className={labelClass}>Résultat</label>
								<select id="quality-result" value={result} disabled={submitting} onChange={(event) => setResult(event.target.value as QualityResult)} className={inputClass}>
									<option value="passed">Conforme</option>
									<option value="failed">Non conforme</option>
									<option value="conditional">Conditionnel</option>
								</select>
							</div>
						</div>

						<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
							<div>
								<label htmlFor="quality-grade" className={labelClass}>Classe <span className="font-normal text-stone-400">(facultatif)</span></label>
								<input id="quality-grade" maxLength={50} value={grade} disabled={submitting} onChange={(event) => setGrade(event.target.value)} placeholder="Ex. Grade A" className={inputClass} />
							</div>
							<div>
								<label htmlFor="quality-moisture" className={labelClass}>Humidité <span className="font-normal text-stone-400">(facultatif)</span></label>
								<div className="relative"><input id="quality-moisture" type="number" min="0" max="100" step="0.01" value={moisture} disabled={submitting} onChange={(event) => setMoisture(event.target.value)} placeholder="0,00" className={`${inputClass} pr-10`} /><span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-stone-500">%</span></div>
							</div>
						</div>

						<div>
							<label htmlFor="quality-comments" className={labelClass}>Commentaire{result !== "passed" ? " obligatoire" : " (facultatif)"}</label>
							<textarea id="quality-comments" rows={3} maxLength={1000} required={result !== "passed"} value={comments} disabled={submitting} onChange={(event) => setComments(event.target.value)} placeholder="Observations du contrôle…" className={`${inputClass} resize-none`} />
						</div>
						{error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
					</div>
					<div className="flex justify-end gap-3 border-t border-stone-200 bg-stone-50 px-6 py-4">
						<button type="button" onClick={handleClose} disabled={submitting} className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-50">Annuler</button>
						<button type="submit" disabled={submitting || loadingLots || Boolean(loadingError) || lots.length === 0} className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Création…" : "Créer le contrôle"}</button>
					</div>
				</form>
			</div>
		</div>
	);
}
