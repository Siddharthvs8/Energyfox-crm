"use client";
import { APP_SLUG } from "@/lib/config";
import { getApiBase } from "@/lib/mock-data";
import { kindForSlot } from "@/lib/docKinds";
import PdfDropField from "@/components/PdfDropField";
import {
  coordsLabel, isLowAccuracy, LOW_ACCURACY_METRES, parsePin, pinNote, pinOf, SiteLocationLinks, SiteMap,
  type SiteLocationData,
} from "@/components/SiteLocation";
import Link from "next/link";
import React, { useEffect, useState, createContext, useContext } from "react";

// Scalar (text/choice) fields — saved via a JSON PATCH.
const TEXT_KEYS = [
  "roof_type", "connection_type", "connected_load", "consumer_number", "phase",
  "building_height", "panel_to_inverter_distance", "kseb_section",
  "feasible_capacity", "plant_capacity", "transformer_feasibility", "neutral_link", "roof_access",
  "parapet_height", "structure_type", "custom_structure_height", "cable_panel_to_dc_db",
  "cable_inverter_to_ac_db", "earthing_cable_length", "lightning_conductor_length",
  "earthing_surface", "anchoring_allowed",
  "name_change", "loan", "loan_amount", "load_enhancement", "email_linked_to_itr",
  "po_signed_date",
] as const;

// An ITR report is only required for loans above this amount.
const ITR_REQUIRED_ABOVE = 200000;

type TextKey = typeof TEXT_KEYS[number];
type Form = Record<TextKey, string> & { rcc_roof_types: string[] };

const EMPTY = {
  ...Object.fromEntries(TEXT_KEYS.map(k => [k, ""])),
  rcc_roof_types: [] as string[],
} as unknown as Form;

const RCC_SUBTYPES = [
  { value: "flat", label: "Flat" }, { value: "slope", label: "Slope" },
  { value: "tiled", label: "Tiled" }, { value: "non_linear", label: "Non linear" },
];

// Site-visit photo slots. Each `key` is a SiteVisitDocument.doc_type that can hold
// multiple uploaded files. (Customer-document slots are rendered explicitly below,
// some of them gated by the Name Change / Loan yes-no flags.)
const PHOTO_FIELDS = [
  { key: "photo_site", label: "Site Photos" },
  { key: "photo_meterbox", label: "Meter Box" },
  // One earthing slot rather than three: each slot already takes as many files
  // as the BDE wants to attach.
  { key: "photo_earthing", label: "Earthing" },
  { key: "photo_directional", label: "Directional" },
  { key: "photo_hand_sketch", label: "Hand Sketch" },
  { key: "photo_feasibility_report", label: "Site Feasibility Report" },
];
const inputCls =
  "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5";

// Field renderers live at module scope (stable component identity) and read shared
// form state from context. Defining them inside the component instead would give them
// a new identity on every keystroke, so React would remount the whole form — stealing
// input focus and scrolling the page back to this section. See SiteVisitCtx.Provider below.
// `shared` docs live in the lead-level pool (inherited across stages); they're
// deleted via a different endpoint and appear under every same-kind slot.
type SVDoc = { id: number; doc_type: string; file: string; uploaded_at?: string; shared?: boolean; kind?: string };
type SVCtx = {
  form: Form;
  set: (k: TextKey, v: string) => void;
  canEdit: boolean;
  documents: SVDoc[];
  addDocs: (docType: string, files: File[]) => void;
  deleteDoc: (doc: SVDoc) => void;
  uploadingType: string | null;
  apiBase: string;
};
const SiteVisitCtx = createContext<SVCtx | null>(null);
const useSV = () => {
  const c = useContext(SiteVisitCtx);
  if (!c) throw new Error("SiteVisitCtx not provided");
  return c;
};

function Text({ k, label, placeholder, digits, maxLength, id }: {
  k: TextKey; label: string; placeholder?: string; digits?: boolean; maxLength?: number;
  /** Lets a later section link back to this field (see FromAbove). */
  id?: string;
}) {
  const { form, set, canEdit } = useSV();
  // A digits-only field drops anything else as it is typed, so a pasted value
  // with spaces or dashes lands clean rather than failing on save.
  const clean = (v: string) => {
    const t = digits ? v.replace(/\D/g, "") : v;
    return maxLength ? t.slice(0, maxLength) : t;
  };
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input id={id} value={form[k]} onChange={e => set(k, clean(e.target.value))} placeholder={placeholder}
        maxLength={maxLength} inputMode={digits ? "numeric" : undefined}
        disabled={!canEdit} className={`${inputCls} disabled:opacity-70 disabled:cursor-not-allowed`} />
    </div>
  );
}

function Select({ k, label, options }: { k: TextKey; label: string; options: { value: string; label: string }[] }) {
  const { form, set, canEdit } = useSV();
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <select value={form[k]} onChange={e => set(k, e.target.value)} disabled={!canEdit} className={`${inputCls} disabled:opacity-70 disabled:cursor-not-allowed`}>
        <option value="">—</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function YesNo({ k, label }: { k: TextKey; label: string }) {
  return <Select k={k} label={label} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />;
}

// One document/photo slot — lists every file uploaded for this doc_type (each with a
// delete control) and lets the BDE add more (multiple files allowed). Uploads/deletes
// happen immediately via the SiteVisitDocument endpoints.
/* The uploaded-file list for a slot, shared by the plain and PDF slot renderers. */
function SVDocList({ docType, readOnly = false }: { docType: string; readOnly?: boolean }) {
  const { documents, canEdit: canEditForm, apiBase, deleteDoc } = useSV();
  const canEdit = canEditForm && !readOnly;
  const mine = documents.filter(d => d.doc_type === docType);
  if (!mine.length) return null;
  return (
    <ul className="mb-2 space-y-1">
      {mine.map(d => {
        const href = d.file.startsWith("http") ? d.file : `${apiBase}${d.file}`;
        const name = decodeURIComponent(d.file.split("/").pop() || "file");
        return (
          <li key={d.id} className="flex items-center gap-2 text-[11px]">
            <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-emerald-600 hover:underline truncate max-w-[150px]" title={name}>{name}</a>
            {canEdit && <button type="button" onClick={() => deleteDoc(d)} title="Delete file" className="font-bold text-rose-500 hover:text-rose-700">✕</button>}
          </li>
        );
      })}
    </ul>
  );
}

/* PDF slot — attach PDFs/files directly, or drop images to generate one PDF. */
function PdfMultiField({ docType, label }: { docType: string; label: string }) {
  const { canEdit, addDocs, uploadingType } = useSV();
  return (
    <PdfDropField docType={docType} label={label} disabled={!canEdit}
      busy={uploadingType === docType} addFiles={addDocs}>
      <SVDocList docType={docType} />
    </PdfDropField>
  );
}

function MultiFileField({ docType, label, id }: {
  docType: string; label: string;
  /** Lets a later section link back to this slot (see FromAbove). */
  id?: string;
}) {
  const { documents, canEdit, apiBase, addDocs, deleteDoc, uploadingType } = useSV();
  const mine = documents.filter(d => d.doc_type === docType);
  const busy = uploadingType === docType;
  return (
    <div id={id}>
      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">{label}</label>
      {mine.length > 0 && (
        <ul className="mb-2 space-y-1">
          {mine.map(d => {
            const href = d.file.startsWith("http") ? d.file : `${apiBase}${d.file}`;
            const name = decodeURIComponent(d.file.split("/").pop() || "file");
            return (
              <li key={d.id} className="flex items-center gap-2 text-[11px]">
                <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-emerald-600 hover:underline truncate max-w-[150px]" title={name}>{name}</a>
                {canEdit && <button type="button" onClick={() => deleteDoc(d)} title="Delete file" className="font-bold text-rose-500 hover:text-rose-700">✕</button>}
              </li>
            );
          })}
        </ul>
      )}
      <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${(!canEdit || busy) ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"}`}>
        {busy ? "Uploading…" : "+ Add file(s)"}
        <input type="file" accept="image/*,application/pdf" multiple disabled={!canEdit || busy} className="hidden"
          onChange={e => { const fs = Array.from(e.target.files || []); e.currentTarget.value = ""; addDocs(docType, fs); }} />
      </label>
    </div>
  );
}

/* A link back to where a field is actually entered: scrolls to it and, when it
   is a box that can be typed in, puts the cursor there. */
function FromAbove({ section, targetId }: { section: string; targetId: string }) {
  const go = () => {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    if (el instanceof HTMLInputElement && !el.disabled) el.focus({ preventScroll: true });
  };
  return (
    <button type="button" onClick={go} className="font-semibold text-indigo-600 hover:underline">
      {section}
    </button>
  );
}

/* A value entered in an earlier section, repeated read-only where a later one
   needs it, so nobody types it twice. Both read the same form field, so it
   follows the typing above before anything is saved. */
function InheritedText({ k, label, section, targetId }: {
  k: TextKey; label: string; section: string; targetId: string;
}) {
  const { form, canEdit } = useSV();
  const empty = !form[k].trim();
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input type="text" readOnly tabIndex={-1} value={form[k]} placeholder="Not filled in yet"
        aria-label={`${label}, from ${section}`} title={`Entered under ${section}. Change it there.`}
        className={`${inputCls} bg-slate-100 text-slate-700 cursor-not-allowed`} />
      <p className="mt-1 text-[11px] text-slate-400">
        {empty && canEdit
          ? <>Enter it under <FromAbove section={section} targetId={targetId} />. It shows here on its own.</>
          : <>From <FromAbove section={section} targetId={targetId} /> above.</>}
      </p>
    </div>
  );
}

/* A document slot from an earlier section, listed read-only where a later one
   needs it. Uploading and deleting stay with the original slot. */
function InheritedFiles({ docType, label, section, targetId }: {
  docType: string; label: string; section: string; targetId: string;
}) {
  const { documents, canEdit } = useSV();
  const has = documents.some(d => d.doc_type === docType);
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {has
        ? <SVDocList docType={docType} readOnly />
        : <p className="mb-1 text-[12px] font-semibold text-slate-400">Not uploaded yet</p>}
      <p className="text-[11px] text-slate-400">
        {!has && canEdit
          ? <>Add it under <FromAbove section={section} targetId={targetId} />. It shows here on its own.</>
          : <>From <FromAbove section={section} targetId={targetId} /> above.</>}
      </p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wide mt-2 mb-1 sm:col-span-2 lg:col-span-3">{children}</h3>;
}

export default function SiteVisitSection({
  leadId, canEdit = true, onSaved, reloadKey = 0, canReopen = false, reopened = false, locked = false,
}: {
  leadId: string; canEdit?: boolean; onSaved?: () => void;
  /** Super admin only — may unlock a signed-off visit so it can be corrected. */
  canReopen?: boolean;
  /** Currently unlocked: the field team can edit again until it is signed off. */
  reopened?: boolean;
  /** Signed off, or handed to documentation — i.e. there is something to unlock. */
  locked?: boolean;
  // Bumped by the page when it changes something this section reads — assigning
  // a product, which seeds the price below. Without it the section keeps the
  // data it loaded on mount and the new price only turns up on a refresh.
  reloadKey?: number;
}) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [siteVisitComplete, setSiteVisitComplete] = useState(false);
  const [reopening, setReopening] = useState(false);
  // lead.value, derived from the two below it rather than typed. Kept in state
  // so the box shows the server's figure until the next save recomputes it.
  const [dealValue, setDealValue] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [productName, setProductName] = useState<string | null>(null);
  const [documents, setDocuments] = useState<SVDoc[]>([]);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Set once the PO date has just been saved — sends the BDE to KSEB Feasibility.
  const [poPrompt, setPoPrompt] = useState(false);
  // The site's Google Maps pin. Saved the moment it is taken, apart from the
  // form's Save, so a BDE who pins the site and drives off has not lost it.
  const [loc, setLoc] = useState<SiteLocationData>({});
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState("");

  // Worked out here as well as on the server so the figure moves as it is typed
  // rather than only after a save. The server is still the one that decides it.
  const priceNum = Number(productPrice) || 0;
  const discountNum = Number(discount) || 0;
  const overDiscounted = discountNum > priceNum;
  const computedDeal = Math.max(0, priceNum - discountNum);

  const apiBase = getApiBase(APP_SLUG);
  const url = `${apiBase}/api/leads/${leadId}/site-visit/`;
  const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem(`${APP_SLUG}_access`)}` });

  const load = (d: any) => {
    setForm({
      ...EMPTY,
      ...Object.fromEntries(TEXT_KEYS.map(k => [k, d[k] ?? ""])),
      rcc_roof_types: d.rcc_roof_types || [],
    } as Form);
    setSiteVisitComplete(!!d.site_visit_complete);
    setDealValue(d.deal_value != null ? String(d.deal_value) : "");
    // Trailing zeros off the server's decimals — "150000.00" in a number box is
    // noise, and it makes the field look edited the moment it loads.
    const money = (v: any) => (v == null || v === "" ? "" : String(Number(v)));
    setProductPrice(money(d.product_price));
    setDiscount(money(d.discount));
    setProductName(d.product_name || null);
    setDocuments(Array.isArray(d.documents) ? d.documents : []);
    setLoc(locationOf(d));
  };

  const locationOf = (d: SiteLocationData): SiteLocationData => ({
    site_latitude: d.site_latitude, site_longitude: d.site_longitude,
    site_location_accuracy: d.site_location_accuracy, site_location_source: d.site_location_source,
    site_location_captured_at: d.site_location_captured_at,
    site_location_captured_by_name: d.site_location_captured_by_name,
  });

  useEffect(() => {
    if (!localStorage.getItem(`${APP_SLUG}_access`)) { setLoading(false); return; }
    fetch(url, { headers: authHeader() })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d) load(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [leadId, reloadKey]);

  // Arriving from the Leads list's "Site Visit" button (/leads/<id>#site-visit).
  // Next.js can't honour the hash itself — this section mounts empty and grows once
  // its data lands — so scroll here after loading, then again when the page above
  // has settled its own height.
  useEffect(() => {
    if (loading || typeof window === "undefined") return;
    if (window.location.hash !== "#site-visit") return;
    const scroll = () => document.getElementById("site-visit")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    const raf = requestAnimationFrame(scroll);
    const t = setTimeout(scroll, 600);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [loading]);

  const set = (k: TextKey, v: string) => { setForm(p => ({ ...p, [k]: v })); setSaved(false); };
  const toggleRcc = (v: string) => {
    setForm(p => ({ ...p, rcc_roof_types: p.rcc_roof_types.includes(v) ? p.rcc_roof_types.filter(x => x !== v) : [...p.rcc_roof_types, v] }));
    setSaved(false);
  };
  // Re-pull just the document list so shared documents re-merge across every
  // same-kind slot — without clobbering unsaved text/choice edits in the form.
  const refetch = async () => {
    try {
      const r = await fetch(url, { headers: authHeader() });
      if (r.ok) { const d = await r.json(); setDocuments(Array.isArray(d.documents) ? d.documents : []); }
    } catch { /* keep current state */ }
  };

  // Documents upload/delete immediately (separate from the scalar "Save" below).
  // Shared customer documents (Aadhaar/PAN/…) go to the lead-level pool so they're
  // inherited by later stages; stage-local slots (photos) use the site-visit endpoint.
  const addDocs = async (docType: string, fileList: File[]) => {
    if (!fileList.length) return;
    const kind = kindForSlot(docType);
    const endpoint = kind
      ? `${apiBase}/api/leads/${leadId}/shared-documents/`
      : `${apiBase}/api/leads/${leadId}/site-visit/documents/`;
    setUploadingType(docType);
    try {
      let any = false;
      for (const file of fileList) {
        const fd = new FormData();
        if (kind) fd.append("kind", kind); else fd.append("doc_type", docType);
        fd.append("file", file);
        const r = await fetch(endpoint, { method: "POST", headers: authHeader(), body: fd });
        if (r.ok) any = true;
        else { const e = await r.json().catch(() => ({})); alert(e.error || `Upload failed for ${file.name}.`); }
      }
      if (any) await refetch();
    } catch { alert("Network error while uploading."); }
    finally { setUploadingType(null); }
  };

  const deleteDoc = async (doc: SVDoc) => {
    if (!window.confirm("Delete this file? This can't be undone.")) return;
    const endpoint = doc.shared
      ? `${apiBase}/api/leads/${leadId}/shared-documents/${doc.id}/`
      : `${apiBase}/api/leads/${leadId}/site-visit/documents/${doc.id}/`;
    try {
      const r = await fetch(endpoint, { method: "DELETE", headers: authHeader() });
      if (r.ok || r.status === 204) await refetch();
      else alert("Could not delete the file.");
    } catch { alert("Network error while deleting."); }
  };

  /** Scalars + rcc_roof_types as JSON. (Files upload separately, immediately.) */
  const scalarPayload = (f: Form) => ({
    ...Object.fromEntries(TEXT_KEYS.map(k => [k, f[k]])),
    // Every other key here is a CharField, where "" is a valid value. This one
    // is a date: an empty string is not, so a cleared date must go as null.
    po_signed_date: f.po_signed_date || null,
    rcc_roof_types: f.rcc_roof_types,
    site_visit_complete: siteVisitComplete,
    // The deal value is not sent: the server derives it from these two, and
    // posting a third figure would only give it something to disagree with.
    product_price: productPrice === "" ? "0" : productPrice,
    discount: discount === "" ? "0" : discount,
  });

  /** Pull something readable out of a DRF error body for the alert. */
  const reason = async (res: Response) => {
    try {
      const e = await res.json();
      const first = Object.entries(e)[0];
      if (!first) return "";
      const [field, msg] = first;
      return `

${field}: ${Array.isArray(msg) ? msg[0] : msg}`;
    } catch { return ""; }
  };

  const save = async () => {
    setSaving(true);
    try {
      const res1 = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(scalarPayload(form)),
      });
      if (!res1.ok) { alert(`Failed to save site visit details.${await reason(res1)}`); return; }
      const data = await res1.json();
      load(data);
      setSaved(true);
      onSaved?.();
      // The server tells us when this save is the one that signed the PO — that's
      // the moment the lead lands on the KSEB feasibility queue.
      if (data.po_just_signed) setPoPrompt(true);
    } catch { alert("Network error while saving site visit."); }
    finally { setSaving(false); }
  };

  /** Picking a PO signed date saves straight away — the date is the trigger for
   *  the feasibility hand-off, so it shouldn't wait behind Save Site Visit. */
  const setPoSignedDate = (value: string) => {
    setForm(prev => {
      const next = { ...prev, po_signed_date: value };
      // save() reads `form`, which won't have updated yet, so patch from `next`.
      if (value) void savePoDate(next);
      return next;
    });
    setSaved(false);
  };

  const savePoDate = async (next: Form) => {
    setSaving(true);
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(scalarPayload(next)),
      });
      if (!res.ok) { alert(`Failed to save the PO signed date.${await reason(res)}`); return; }
      const data = await res.json();
      load(data);
      setSaved(true);
      onSaved?.();
      if (data.po_just_signed) setPoPrompt(true);
    } catch { alert("Network error while saving the PO signed date."); }
    finally { setSaving(false); }
  };

  /** Saves only the location — not the rest of the form, which may hold edits
   *  that are not ready — and takes back only the location from the reply. */
  const saveLocation = async (body: Record<string, unknown>) => {
    setLocating(true);
    setLocError("");
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        // The server's own words ("The latitude has to be between -90 and 90."),
        // without the field name in front of them.
        const e = await res.json().catch(() => ({}));
        const first = Object.values(e || {})[0];
        const why = Array.isArray(first) ? String(first[0]) : typeof first === "string" ? first : "";
        setLocError(`Could not save the location.${why ? ` ${why}` : ""}`);
        return false;
      }
      setLoc(locationOf(await res.json()));
      onSaved?.();
      return true;
    } catch { setLocError("Network error while saving the location."); return false; }
    finally { setLocating(false); }
  };

  /** One tap at the site: the device's own position, as precise as it can give. */
  const captureLocation = () => {
    setLocError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocError("This browser cannot share its location. Enter the coordinates by hand instead.");
      return;
    }
    // Browsers only hand out a position to a secure (https) page.
    if (!window.isSecureContext) {
      setLocError("Location only works on the secure (https) address of the CRM.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        void saveLocation({
          site_latitude: Number(pos.coords.latitude.toFixed(6)),
          site_longitude: Number(pos.coords.longitude.toFixed(6)),
          site_location_accuracy: Math.round(pos.coords.accuracy),
          site_location_source: "gps",
        });
      },
      err => {
        setLocating(false);
        setLocError(err.code === err.PERMISSION_DENIED
          ? "Location is blocked for this site. Allow location for the CRM in the browser's site settings (the icon beside the address), then try again."
          : err.code === err.TIMEOUT
            ? "Getting the location took too long. Step outside, away from the roof slab, and try again."
            : "The device could not work out where it is. Turn on location (GPS) and try again.");
      },
      // A phone's first GPS fix of the day can take a while; a fresh one is
      // wanted all the same, not one remembered from the road on the way.
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    );
  };

  const saveManual = async () => {
    const typed = parsePin(manualText);
    if (typed === "short-link") {
      setLocError("A short maps.app.goo.gl link cannot be read here. Open it, then copy the coordinates (press and hold the pin) or the full link from the address bar.");
      return;
    }
    if (!typed) {
      setLocError("Enter the coordinates as latitude, longitude — e.g. 10.016789, 76.345679 — or paste a Google Maps link.");
      return;
    }
    const ok = await saveLocation({
      site_latitude: Number(typed.lat.toFixed(6)), site_longitude: Number(typed.lng.toFixed(6)),
      site_location_accuracy: null, site_location_source: "manual",
    });
    if (ok) { setManualOpen(false); setManualText(""); }
  };

  const removeLocation = async () => {
    if (!window.confirm("Remove the site location? The purchase and project teams will no longer see it.")) return;
    await saveLocation({ site_latitude: null, site_longitude: null });
  };

  const pin = pinOf(loc);

  // Field state shared with the module-level renderers via context (see SVCtx above).
  const ctx: SVCtx = { form, set, canEdit, documents, addDocs, deleteDoc, uploadingType, apiBase };

  // ITR is only asked for above ₹2 lakh. Ignore any currency symbols/commas typed in.
  const loanAmountValue = parseFloat((form.loan_amount || "").replace(/[^0-9.]/g, ""));
  const loanNeedsItr = Number.isFinite(loanAmountValue) && loanAmountValue > ITR_REQUIRED_ABOVE;

  return (
    <div id="site-visit" className="mt-6 scroll-mt-6 bg-white rounded-2xl border border-slate-200/70 shadow-sm">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-semibold text-slate-900">Site Visit Details</h2>
        <p className="text-xs text-slate-400 mt-0.5">Filled by the BDE after the site visit.</p>
      </div>

      {loading ? (
        <div className="px-6 py-10 text-center text-sm text-slate-400">Loading…</div>
      ) : (
        <>
        <SiteVisitCtx.Provider value={ctx}>
        <div className="p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Site location — first, because it is taken on arrival: standing at
              the site, one tap pins it from the device. Saved on the spot and
              read by purchase & logistics and the project team. */}
          <SectionTitle>Site Location (Google Maps)</SectionTitle>
          <div className="sm:col-span-2 lg:col-span-3">
            {pin ? (
              <div className="grid lg:grid-cols-2 gap-4 items-start">
                <SiteMap pin={pin} className="h-52" />
                <div className="space-y-2 min-w-0">
                  <p className="font-mono text-sm font-semibold text-slate-800">{coordsLabel(pin)}</p>
                  <p className="text-[11px] text-slate-500">{pinNote(loc)}</p>
                  {isLowAccuracy(loc) && (
                    <p className="text-[11px] font-semibold text-amber-700">
                      Low accuracy (±{loc.site_location_accuracy} m) — this may not be the site. Pin it
                      again on a phone, outdoors at the site, for a fix within {LOW_ACCURACY_METRES} m.
                    </p>
                  )}
                  <SiteLocationLinks pin={pin} />
                  {canEdit && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button type="button" onClick={captureLocation} disabled={locating}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition disabled:opacity-50">
                        {locating ? "Getting location…" : "Update to my current location"}
                      </button>
                      <button type="button" onClick={() => { setManualOpen(true); setLocError(""); }} disabled={locating}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition disabled:opacity-50">
                        Enter by hand
                      </button>
                      <button type="button" onClick={removeLocation} disabled={locating}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-50">
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : canEdit ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="text-sm text-slate-600 flex-1">
                  Not pinned yet. Standing at the site, tap the button — this device&apos;s location is saved
                  at once, and the purchase and project teams get it on Google Maps.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={captureLocation} disabled={locating}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-50">
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
                    </svg>
                    {locating ? "Getting location…" : "Use my current location"}
                  </button>
                  <button type="button" onClick={() => { setManualOpen(true); setLocError(""); }} disabled={locating}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50">
                    Enter by hand
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Not pinned on this site visit.</p>
            )}
            {manualOpen && canEdit && (
              <div className="mt-3 flex flex-col sm:flex-row gap-2">
                <input value={manualText} onChange={e => setManualText(e.target.value)} autoFocus
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void saveManual(); } }}
                  placeholder="10.016789, 76.345679 — or paste a Google Maps link"
                  aria-label="Site coordinates or Google Maps link"
                  className={inputCls} />
                <div className="flex gap-2 flex-shrink-0">
                  <button type="button" onClick={() => void saveManual()} disabled={locating}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-50">
                    Save location
                  </button>
                  <button type="button" onClick={() => { setManualOpen(false); setManualText(""); setLocError(""); }}
                    className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition">
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {locError && <p role="alert" className="mt-2 text-[11px] font-semibold text-rose-600">{locError}</p>}
          </div>

          {/* Deal — settled by the BDE (no longer by the tele caller). The value
              is derived from the two figures above it rather than typed, so it
              can always be explained by the price and the discount. */}
          <SectionTitle>Deal</SectionTitle>
          <div>
            <label className={labelCls}>Product Price (₹)</label>
            <input type="number" min="0" step="0.01" value={productPrice} disabled={!canEdit}
              onChange={e => { setProductPrice(e.target.value); setSaved(false); }}
              placeholder="0"
              className={`${inputCls} font-mono disabled:opacity-70 disabled:cursor-not-allowed`} />
            {productName && (
              <p className="mt-1 text-[11px] text-slate-400">{productName}</p>
            )}
          </div>
          <div>
            <label className={labelCls}>Discount (₹)</label>
            <input type="number" min="0" step="0.01" value={discount} disabled={!canEdit}
              onChange={e => { setDiscount(e.target.value); setSaved(false); }}
              placeholder="0"
              className={`${inputCls} font-mono disabled:opacity-70 disabled:cursor-not-allowed`} />
            {overDiscounted && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600">
                More than the product price — the deal cannot be worth less than nothing.
              </p>
            )}
          </div>
          <div>
            <label className={labelCls}>Deal Value (₹)</label>
            <input type="text" readOnly value={computedDeal.toLocaleString("en-IN")}
              title="Product price minus discount. Change either of those to change it."
              className={`${inputCls} font-mono bg-slate-100 text-slate-700 cursor-not-allowed`} />
            <p className="mt-1 text-[11px] text-slate-400">Price − discount.</p>
          </div>

          {/* Roof */}
          <SectionTitle>Roof</SectionTitle>
          <Select k="roof_type" label="Roof Type" options={[{ value: "rcc", label: "RCC" }, { value: "sheet", label: "Sheet" }, { value: "mixed", label: "Mixed" }]} />
          {form.roof_type === "rcc" && (
            <div className="sm:col-span-2">
              <label className={labelCls}>RCC Roof Type (select multiple)</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {RCC_SUBTYPES.map(o => {
                  const active = form.rcc_roof_types.includes(o.value);
                  return (
                    <button type="button" key={o.value} onClick={() => toggleRcc(o.value)} disabled={!canEdit}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all disabled:opacity-60 disabled:cursor-not-allowed ${active ? "bg-indigo-600 text-white border-indigo-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Electrical & Supply */}
          <SectionTitle>Electrical &amp; Supply</SectionTitle>
          <Select k="connection_type" label="Connection Type" options={[{ value: "commercial", label: "Commercial" }, { value: "residential", label: "Residential" }]} />
          <Text k="connected_load" label="Connected Load" />
          <Text k="consumer_number" label="Consumer Number" digits maxLength={15} />
          <Select k="phase" label="Phase" options={[{ value: "1ph", label: "1 Phase" }, { value: "3ph", label: "3 Phase" }]} />
          <Text k="building_height" label="Building Height" />
          <Text k="panel_to_inverter_distance" label="Solar Panel to Inverter Distance" />
          <Text k="kseb_section" label="KSEB Section" id="sv-kseb-section" />
          <Text k="feasible_capacity" label="Feasible Capacity" />
          <Text k="plant_capacity" label="Plant Capacity" placeholder="e.g. 5 kW" />
          <YesNo k="transformer_feasibility" label="Transformer Feasibility" />
          <YesNo k="neutral_link" label="Neutral Link" />

          {/* Roof access / structure. A sheet roof has no parapet and takes a
              custom structure regardless, so only its height is asked for. */}
          <SectionTitle>Roof Access &amp; Structure</SectionTitle>
          {form.roof_type === "sheet" ? (
            <Text k="custom_structure_height" label="Custom Structure Height" />
          ) : (
            <>
              <Text k="roof_access" label="Access to the Roof" />
              <Text k="parapet_height" label="Parapet Height" />
              <Select k="structure_type" label="Structure Type" options={[{ value: "table_top", label: "Table top" }, { value: "custom", label: "Custom" }]} />
              {form.structure_type === "custom" && <Text k="custom_structure_height" label="Custom Structure Height" />}
              <YesNo k="anchoring_allowed" label="Anchoring in Roof Allowed?" />
            </>
          )}

          {/* Cabling */}
          <SectionTitle>Cabling Requirements (meters)</SectionTitle>
          <Text k="cable_panel_to_dc_db" label="Panel to DC DB" />
          <Text k="cable_inverter_to_ac_db" label="Inverter to AC DB" />
          <Text k="earthing_cable_length" label="Earthing Cable Length" />
          <Text k="lightning_conductor_length" label="Lightning Conductor Length" />

          {/* Earthing */}
          <SectionTitle>Earthing</SectionTitle>
          <Select k="earthing_surface" label="Earthing Surface" options={[
            { value: "soil", label: "Soil" }, { value: "concrete", label: "Concrete" },
            { value: "tile", label: "Tile" }, { value: "interlock", label: "Interlock" },
          ]} />

          {/* Customer details */}
          <SectionTitle>Customer Details</SectionTitle>
          <YesNo k="name_change" label="Name Change" />
          <YesNo k="loan" label="Loan" />
          <YesNo k="load_enhancement" label="Load Enhancement" />

          {/* General documents (always needed) */}
          <SectionTitle>Customer Documents</SectionTitle>
          <MultiFileField docType="kseb_bill_file" label="KSEB Bill" id="sv-kseb-bill" />
          <MultiFileField docType="aadhaar_card" label="Aadhaar Card" />
          <MultiFileField docType="pan_card" label="PAN Card" />
          <MultiFileField docType="passbook" label="Passbook" />
          {/* Land tax is captured here rather than under Name Change, because
              Documentation Stage 1 needs it for the loan paperwork too — and a
              loan customer may have no name change at all. One upload, inherited
              by both stages. */}
          <MultiFileField docType="land_tax" label="Land Tax Details" />

          {/* Name-change documents — only relevant (and shown) when Name Change = Yes */}
          {form.name_change === "yes" && (
            <>
              <SectionTitle>Name Change Documents</SectionTitle>
              <MultiFileField docType="ownership_certificate" label="Ownership Certificate" />
              <MultiFileField docType="customer_passport_photo" label="Customer Passport Photo" />
              <MultiFileField docType="building_certificate" label="Building Certificate" />
            </>
          )}

          {/* Loan documents — only relevant (and shown) when Loan = Yes */}
          {form.loan === "yes" && (
            <>
              <SectionTitle>Loan Documents</SectionTitle>
              <Text k="loan_amount" label="Required Loan Amount (₹)" placeholder="e.g. 250000" />
              <Text k="email_linked_to_itr" label="Email linked to Passbook" placeholder="email@example.com" />
              {/* Entered once, further up (Customer Documents, Electrical & Supply).
                  Shown here read-only so the loan paperwork reads complete in one
                  place without asking for them a second time. */}
              <InheritedFiles docType="kseb_bill_file" label="KSEB Bill"
                section="Customer Documents" targetId="sv-kseb-bill" />
              <InheritedText k="kseb_section" label="KSEB Section"
                section="Electrical & Supply" targetId="sv-kseb-section" />
              {loanNeedsItr ? (
                <MultiFileField docType="itr_report" label="ITR Report" />
              ) : (
                <div className="sm:col-span-2 lg:col-span-3">
                  <p className="text-[11px] text-slate-400">
                    An ITR report is required only for loans above ₹{ITR_REQUIRED_ABOVE.toLocaleString("en-IN")}.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Site visit photos */}
          <SectionTitle>Site Visit Photos</SectionTitle>
          {PHOTO_FIELDS.map(f => <MultiFileField key={f.key} docType={f.key} label={f.label} />)}

          {/* Purchase order — captured once here; Documentation Stage 1 inherits it
              into its For MNRE and For Loan slots. */}
          <SectionTitle>Purchase Order</SectionTitle>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="text-[11px] text-slate-400 -mt-2 mb-2">
              Uploaded once here — it appears automatically under Documentation Stage 1&apos;s For MNRE and For Loan sections.
            </p>
          </div>
          <PdfMultiField docType="purchase_order" label="Purchase Order" />

          {/* Signing the PO starts the KSEB feasibility clock (due 2 days later),
              so it saves on pick and hands the BDE straight over. */}
          <div>
            <label className={labelCls}>PO Signed Date</label>
            <input type="date" value={form.po_signed_date} disabled={!canEdit}
              onChange={e => setPoSignedDate(e.target.value)}
              className={`${inputCls} disabled:opacity-70 disabled:cursor-not-allowed`} />
            <p className="text-[10px] text-slate-400 mt-1">
              Saves immediately and adds this lead to KSEB Feasibility.
            </p>
          </div>
        </div>
        </SiteVisitCtx.Provider>

        {/* PO signed → go and take the feasibility. */}
        {poPrompt && (
          <div className="popup-overlay">
            <div className="popup-backdrop" />
            <div className="popup-card max-w-md w-full p-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <svg width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M12 2v4" /><path d="M12 18v4" /><circle cx="12" cy="12" r="4" /><path d="M2 12h4" /><path d="M18 12h4" /></svg>
              </div>
              <h3 className="text-base font-bold text-slate-900">Purchase order signed</h3>
              <p className="text-sm text-slate-500 mt-2">
                Site visit saved. Go to the <span className="font-semibold text-slate-700">KSEB Feasibility</span> section
                and complete the feasibility requirements — it is due within 2 days of the PO date.
              </p>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setPoPrompt(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">
                  Later
                </button>
                <Link href={`/feasibility`}
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all text-center">
                  Go to KSEB Feasibility
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Actions — placed at the bottom of the form. */}
        <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-slate-100">
          <label className={`flex items-center gap-2 text-xs font-semibold ${siteVisitComplete ? "text-emerald-600" : "text-slate-500"} ${canEdit ? "cursor-pointer" : "cursor-default"}`}>
            <input type="checkbox" checked={siteVisitComplete} disabled={!canEdit}
              onChange={e => { setSiteVisitComplete(e.target.checked); setSaved(false); }}
              className="w-4 h-4 rounded accent-emerald-600" />
            Site visit complete
          </label>
          {reopened && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">
              Reopened — sign off again to lock it
            </span>
          )}
          {/* Unlocking is the super admin's alone, and it is logged against the
              lead. It stays available after the hand-off to documentation,
              which is the case it exists for: a wrong capacity is usually
              spotted downstream, long after the BDE signed off. */}
          {canReopen && locked && !reopened && (
            <button
              onClick={async () => {
                if (!confirm("Reopen this site visit so it can be corrected? The lead stays where it is, and the BDE gets edit access back until it is signed off again.")) return;
                setReopening(true);
                try {
                  const r = await fetch(`${apiBase}/api/leads/${leadId}/reopen-site-visit/`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${localStorage.getItem(`${APP_SLUG}_access`)}` },
                  });
                  const d = await r.json().catch(() => ({}));
                  if (!r.ok) { alert(d.error || "Could not reopen this site visit."); return; }
                  onSaved?.();
                } catch { alert("Network error while reopening."); }
                finally { setReopening(false); }
              }}
              disabled={reopening}
              className="px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition-all disabled:opacity-40">
              {reopening ? "Reopening…" : "Reopen site visit"}
            </button>
          )}
          {saved && <span className="text-xs font-semibold text-emerald-600">Saved ✓</span>}
          {canEdit ? (
            <button onClick={save} disabled={saving || loading || overDiscounted}
              title={overDiscounted ? "The discount is more than the product price." : undefined}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all disabled:opacity-40">
              {saving ? "Saving…" : "Save Site Visit"}
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">View only</span>
          )}
        </div>
        </>
      )}
    </div>
  );
}
