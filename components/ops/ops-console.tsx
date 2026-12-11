"use client";

import Image from "next/image";
import { CSSProperties, FormEvent, ReactNode, useCallback, useEffect, useId, useMemo, useState } from "react";
import { CONTENT_COLLECTIONS, contentPayloadSchemas, type ContentCollection, type ContentPayload } from "@/lib/ops/content-validation";

type Collection = ContentCollection;
type Media = { src: string; alt: string; publicId?: string; resourceType?: "image" | "video"; width?: number; height?: number; duration?: number };
type HeroData = ContentPayload<"hero">;
type Coach = ContentPayload<"coaches">["items"][number];
type CommunityPhoto = ContentPayload<"community">["items"][number];
type Offering = ContentPayload<"offerings">["items"][number];
type ExperiencePhoto = ContentPayload<"settings">["experiencePhotos"][number];
type SettingsData = ContentPayload<"settings">;
type Payloads = { [K in Collection]: ContentPayload<K> };
type Doc<K extends Collection> = { payload: Payloads[K]; revision: number };
type Documents = Partial<{ [K in Collection]: Doc<K> }>;
type ContentReadiness = { missing: Collection[]; invalid: Collection[]; publishingEnabled: boolean };
type Lead = { leadId: string; submittedAt: string; rowNumber: number; name: string; email: string; phone: string; preferredContactMethod: string; fitnessGoal: string; message: string; staffStatus: string; staffNotes: string };
type Section = Collection | "inquiries" | "overview";

const navigation: { id: Section; label: string; icon: string; blurb: string }[] = [
  { id: "overview", label: "Overview", icon: "dashboard", blurb: "What needs your attention today." },
  { id: "hero", label: "Hero", icon: "movie", blurb: "The first thing visitors see." },
  { id: "coaches", label: "Coaches", icon: "fitness_center", blurb: "Profiles and portraits." },
  { id: "community", label: "Community", icon: "photo_library", blurb: "Photos in the gallery." },
  { id: "offerings", label: "Pricing & Offerings", icon: "sell", blurb: "Plans and prices." },
  { id: "inquiries", label: "Inquiries", icon: "inbox", blurb: "New leads and follow-ups." },
  { id: "settings", label: "Website Settings", icon: "settings", blurb: "Hours, contact, map and FAQ." },
];

function Icon({ children }: { children: string }) { return <span className="material-symbols-outlined" aria-hidden="true">{children}</span>; }
function Thumb({ media }: { media: Media | null | undefined }) {
  if (!media?.src) return <span className="ops-thumb ops-thumb-icon" aria-hidden="true"><Icon>image</Icon></span>;
  return <span className="ops-thumb" aria-hidden="true"><Image src={media.src} alt="" width={96} height={96} unoptimized /></span>;
}
function makeId() { return globalThis.crypto.randomUUID(); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null; }
function isCollection(value: Section): value is Collection { return CONTENT_COLLECTIONS.some((collection) => collection === value); }

function useOpsDocs() {
  const [documents, setDocuments] = useState<Documents | null>(null);
  const [readiness, setReadiness] = useState<ContentReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reload = useCallback(async () => {
    setLoading(true); setLoadError("");
    try {
      const response = await fetch("/api/ops/content", { cache: "no-store" });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(isRecord(body) && typeof body.error === "string" ? body.error : "Content could not be loaded.");
      if (!isRecord(body)) throw new Error("Content response could not be read.");
      const next: Documents = {};
      if (Array.isArray(body.documents)) for (const raw of body.documents) {
        if (!isRecord(raw) || typeof raw.collection !== "string" || typeof raw.revision !== "number") continue;
        switch (raw.collection) {
          case "hero": { const parsed = contentPayloadSchemas.hero.safeParse(raw.payload); if (parsed.success) next.hero = { payload: parsed.data, revision: raw.revision }; break; }
          case "coaches": { const parsed = contentPayloadSchemas.coaches.safeParse(raw.payload); if (parsed.success) next.coaches = { payload: parsed.data, revision: raw.revision }; break; }
          case "community": { const parsed = contentPayloadSchemas.community.safeParse(raw.payload); if (parsed.success) next.community = { payload: parsed.data, revision: raw.revision }; break; }
          case "offerings": { const parsed = contentPayloadSchemas.offerings.safeParse(raw.payload); if (parsed.success) next.offerings = { payload: parsed.data, revision: raw.revision }; break; }
          case "settings": { const parsed = contentPayloadSchemas.settings.safeParse(raw.payload); if (parsed.success) next.settings = { payload: parsed.data, revision: raw.revision }; break; }
        }
      }
      const rawReadiness = isRecord(body.readiness) ? body.readiness : {};
      const validCollectionList = (value: unknown) => Array.isArray(value) ? value.filter((item): item is Collection => typeof item === "string" && CONTENT_COLLECTIONS.some((collection) => collection === item)) : [];
      setReadiness({ missing: validCollectionList(rawReadiness.missing), invalid: validCollectionList(rawReadiness.invalid), publishingEnabled: rawReadiness.publishingEnabled === true });
      setDocuments(next);
    } catch (error) { setDocuments(null); setReadiness(null); setLoadError(error instanceof Error ? error.message : "Content could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { documents, setDocuments, readiness, loading, loadError, reload };
}

async function uploadMedia(file: File, onProgress: (status: string) => void): Promise<Media> {
  const resourceType = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : null;
  if (!resourceType) throw new Error("Choose an image or video file.");
  if (file.size > (resourceType === "video" ? 100 : 10) * 1024 * 1024) throw new Error(`This ${resourceType} is larger than the upload limit.`);
  onProgress("Uploading…");
  const signResponse = await fetch("/api/ops/upload-signature", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resourceType }) });
  const signature = await signResponse.json() as { cloudName?: string; apiKey?: string; timestamp?: number; publicId?: string; eager?: string; callbackUrl?: string; signature?: string; error?: string };
  if (!signResponse.ok || !signature.cloudName || !signature.signature || !signature.apiKey || !signature.publicId || !signature.timestamp || !signature.eager || !signature.callbackUrl) throw new Error(signature.error ?? "Upload is not configured.");
  const form = new FormData();
  form.set("file", file); form.set("api_key", signature.apiKey); form.set("timestamp", String(signature.timestamp)); form.set("public_id", signature.publicId);
  form.set("eager", signature.eager); form.set("eager_async", "true"); form.set("eager_notification_url", signature.callbackUrl); form.set("signature", signature.signature);
  const cloudResponse = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/${resourceType}/upload`, { method: "POST", body: form });
  const uploaded = await cloudResponse.json() as { public_id?: string; error?: { message?: string } };
  if (!cloudResponse.ok || uploaded.public_id !== signature.publicId) {
    await fetch("/api/ops/media/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicId: signature.publicId, resourceType }) }).catch(() => undefined);
    throw new Error(uploaded.error?.message ?? "Upload failed.");
  }
  onProgress("Processing image and video versions…");
  const verifyResponse = await fetch("/api/ops/media/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicId: uploaded.public_id, resourceType }) });
  if (!verifyResponse.ok) {
    const verified = await verifyResponse.json() as { error?: string };
    throw new Error(verified.error ?? "Upload could not be verified.");
  }
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const statusResponse = await fetch(`/api/ops/media/verify?publicId=${encodeURIComponent(uploaded.public_id)}`, { cache: "no-store" });
    const status = await statusResponse.json() as { state?: string; media?: Media | null; error?: string };
    if (!statusResponse.ok) throw new Error(status.error ?? "Upload status could not be checked.");
    if (status.state === "ready" && status.media) { onProgress("Ready"); return status.media; }
    if (status.state === "failed") throw new Error("Cloudinary could not prepare this file. Please try a different file.");
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("Media processing is taking longer than expected. The current website media remains unchanged; try again later.");
}

function MediaPicker({ label, kind, media, onChange }: { label: string; kind: "image" | "video"; media: Media | null; onChange: (value: Media | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("Uploading…");
  const [error, setError] = useState("");
  return <div className="ops-media-picker"><label>{label}<input type="file" accept={kind === "image" ? "image/*" : "video/*"} disabled={busy} onChange={async (event) => {
    const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setBusy(true); setProgress("Uploading…"); setError("");
    try { const next = await uploadMedia(file, setProgress); if (next.resourceType !== kind) throw new Error(`Choose a ${kind} file.`); onChange(next); }
    catch (cause) { setProgress("Failed"); setError(cause instanceof Error ? cause.message : "Upload failed."); }
    finally { setBusy(false); input.value = ""; }
  }} /></label>
  {busy || error ? <span className="ops-inline-status" role="status">{progress}</span> : null}
  {error ? <span className="ops-form-error" role="alert">{error}</span> : null}
  {media ? <div className="ops-media-preview">{kind === "video" ? <video src={media.src} controls muted playsInline /> : <Image src={media.src} alt={media.alt} width={160} height={100} unoptimized />}<button type="button" className="ops-text-button" onClick={() => onChange(null)}>Remove</button></div> : <span className="ops-inline-status">No {kind} selected</span>}
  </div>;
}

function Field({ label, value, onChange, multiline = false, type = "text", hint }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; hint?: string }) {
  const id = `ops-field-${useId()}`;
  return <div className="ops-field"><label htmlFor={id}>{label}</label>{multiline ? <textarea id={id} rows={3} value={value} onChange={(event) => onChange(event.target.value)} /> : <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} />}{hint ? <small>{hint}</small> : null}</div>;
}

function HeroEditor({ value, update }: { value: HeroData; update: (value: HeroData) => void }) {
  return <div className="ops-editor-grid">
    <div className="ops-editor-wide"><MediaPicker label="Desktop hero video (MP4 or MOV, up to 60 seconds)" kind="video" media={value.desktopVideo} onChange={(desktopVideo) => update({ ...value, desktopVideo })} /></div>
    <div className="ops-editor-wide"><MediaPicker label="Mobile hero video (optional)" kind="video" media={value.mobileVideo} onChange={(mobileVideo) => update({ ...value, mobileVideo })} /></div>
    <div className="ops-editor-wide"><MediaPicker label="Video poster or hero fallback image" kind="image" media={value.poster} onChange={(poster) => update({ ...value, poster })} />{value.poster ? <Field label="Poster image description" value={value.poster.alt} onChange={(alt) => update({ ...value, poster: value.poster ? { ...value.poster, alt } : null })} /> : null}</div>
    <p className="ops-note ops-editor-wide">The public hero has no overlay copy. A missing mobile video uses the desktop video; a missing or unavailable video uses the selected poster.</p>
  </div>;
}

function CoachEditor({ items, update }: { items: Coach[]; update: (items: Coach[]) => void }) {
  const patch = (id: string, change: Partial<Coach>) => update(items.map((item) => item.id === id ? { ...item, ...change } : item));
  return <div className="ops-card-list">{items.map((coach, index) => <article className="ops-item-card" key={coach.id}>
    <header><div><Thumb media={coach.media} /><span className="ops-item-title"><strong>{coach.name || "New coach"}</strong><span className={`ops-visibility${coach.visible ? "" : " is-hidden"}`}>{coach.visible ? "Visible" : "Hidden"}</span></span></div><div className="ops-item-actions"><button type="button" aria-label={`Move ${coach.name} up`} disabled={index === 0} onClick={() => { const next = [...items]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; update(next); }}>↑</button><button type="button" aria-label={`Move ${coach.name} down`} disabled={index === items.length - 1} onClick={() => { const next = [...items]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; update(next); }}>↓</button><button type="button" className="ops-delete-button" onClick={() => { if (window.confirm(`Remove ${coach.name || "this coach"} from the website?`)) update(items.filter((item) => item.id !== coach.id)); }}>Delete</button></div></header>
    <div className="ops-editor-grid"><Field label="Coach name" value={coach.name} onChange={(name) => patch(coach.id, { name })} /><Field label="Role" value={coach.role} onChange={(role) => patch(coach.id, { role })} /><Field label="Biography" value={coach.biography} multiline onChange={(biography) => patch(coach.id, { biography })} /><Field label="Specialties" value={coach.specialties} onChange={(specialties) => patch(coach.id, { specialties })} /><Field label="Quote" value={coach.quote} multiline onChange={(quote) => patch(coach.id, { quote })} /><Field label="Coaching note" value={coach.note} onChange={(note) => patch(coach.id, { note })} /><label className="ops-checkbox"><input type="checkbox" checked={coach.visible} onChange={(event) => patch(coach.id, { visible: event.target.checked })} /> Show on website</label><Field label="Portrait description" value={coach.media.alt} onChange={(alt) => patch(coach.id, { media: { ...coach.media, alt } })} /><div className="ops-editor-wide"><MediaPicker label="Coach picture" kind="image" media={coach.media} onChange={(media) => media && patch(coach.id, { media })} /></div></div>
  </article>)}<button type="button" className="ops-button ops-button-secondary" onClick={() => update([...items, { id: makeId(), name: "", role: "", biography: "", specialties: "", quote: "", note: "", media: { src: "/brand/daily-habit-mark.png", alt: "" }, visible: true }])}>+ Add coach</button></div>;
}

function CommunityEditor({ items, update }: { items: CommunityPhoto[]; update: (items: CommunityPhoto[]) => void }) {
  const patch = (id: string, change: Partial<CommunityPhoto>) => update(items.map((item) => item.id === id ? { ...item, ...change } : item));
  return <div className="ops-card-list">{items.map((photo, index) => <article className="ops-item-card" key={photo.id}><header><div><Thumb media={photo.media} /><span className="ops-item-title"><strong>Photo {index + 1}</strong><span className={`ops-visibility${photo.visible ? "" : " is-hidden"}`}>{photo.visible ? "Visible" : "Hidden"}</span></span></div><div className="ops-item-actions"><button type="button" aria-label={`Move photo ${index + 1} up`} disabled={index === 0} onClick={() => { const next = [...items]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; update(next); }}>↑</button><button type="button" aria-label={`Move photo ${index + 1} down`} disabled={index === items.length - 1} onClick={() => { const next = [...items]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; update(next); }}>↓</button><button type="button" className="ops-delete-button" onClick={() => { if (window.confirm("Delete this community photo?")) update(items.filter((item) => item.id !== photo.id)); }}>Delete</button></div></header><div className="ops-editor-grid"><Field label="Caption" value={photo.caption} multiline onChange={(caption) => patch(photo.id, { caption })} /><Field label="Image description (alt text)" value={photo.media.alt} onChange={(alt) => patch(photo.id, { media: { ...photo.media, alt } })} /><label className="ops-checkbox"><input type="checkbox" checked={photo.visible} onChange={(event) => patch(photo.id, { visible: event.target.checked })} /> Show on website</label><div className="ops-editor-wide"><MediaPicker label="Community photo" kind="image" media={photo.media} onChange={(media) => media && patch(photo.id, { media })} /></div></div></article>)}<button type="button" className="ops-button ops-button-secondary" onClick={() => update([...items, { id: makeId(), media: { src: "/brand/daily-habit-mark.png", alt: "" }, caption: "", visible: true }])}>+ Add photo</button></div>;
}

function OfferingEditor({ value, update }: { value: Payloads["offerings"]; update: (value: Payloads["offerings"]) => void }) {
  const patch = (id: string, change: Partial<Offering>) => update({ ...value, items: value.items.map((item) => item.id === id ? { ...item, ...change } : item) });
  return <><div className="ops-editor-grid ops-panel-intro"><Field label="Section title" value={value.title} onChange={(title) => update({ ...value, title })} /><Field label="Section description" value={value.description} multiline onChange={(description) => update({ ...value, description })} /><Field label="Pricing note" value={value.note} multiline onChange={(note) => update({ ...value, note })} /></div><div className="ops-card-list">{value.items.map((item, index) => <article className="ops-item-card" key={item.id}><header><div><span className="ops-thumb ops-thumb-icon" aria-hidden="true"><Icon>{item.featured ? "star" : "sell"}</Icon></span><span className="ops-item-title"><strong>{item.name || "New offering"}</strong><span className={`ops-visibility${item.visible ? "" : " is-hidden"}`}>{item.visible ? "Visible" : "Hidden"}</span></span></div><div className="ops-item-actions"><button type="button" aria-label="Move offering up" disabled={index === 0} onClick={() => { const next = [...value.items]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; update({ ...value, items: next }); }} >↑</button><button type="button" aria-label="Move offering down" disabled={index === value.items.length - 1} onClick={() => { const next = [...value.items]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; update({ ...value, items: next }); }}>↓</button><button type="button" className="ops-delete-button" onClick={() => { if (window.confirm(`Delete ${item.name || "this offering"}?`)) update({ ...value, items: value.items.filter((entry) => entry.id !== item.id) }); }}>Delete</button></div></header><div className="ops-editor-grid"><Field label="Offering name" value={item.name} onChange={(name) => patch(item.id, { name })} /><Field label="Badge" value={item.badge} onChange={(badge) => patch(item.id, { badge })} /><Field label="Description" value={item.description} multiline onChange={(description) => patch(item.id, { description })} /><Field label="Price label" value={item.priceLabel} onChange={(priceLabel) => patch(item.id, { priceLabel, priceMinor: null })} hint="Use a short label such as Standard, Guided, or Contact us." /><Field label="Price (PHP)" type="number" value={item.priceMinor === null ? "" : String(item.priceMinor / 100)} onChange={(price) => patch(item.id, { priceMinor: price.trim() ? Math.round(Number(price) * 100) : null, priceLabel: price.trim() ? "" : item.priceLabel })} hint="Optional; leave empty to show the price label." /><Field label="Billing note" value={item.priceNote} onChange={(priceNote) => patch(item.id, { priceNote })} /><Field label="Included features (one per line)" value={item.features.join("\n")} multiline onChange={(features) => patch(item.id, { features: features.split("\n").map((x) => x.trim()).filter(Boolean) })} /><Field label="Not included (one per line)" value={item.exclusions.join("\n")} multiline onChange={(exclusions) => patch(item.id, { exclusions: exclusions.split("\n").map((x) => x.trim()).filter(Boolean) })} /><label className="ops-checkbox"><input type="checkbox" checked={item.featured} onChange={(event) => patch(item.id, { featured: event.target.checked })} /> Mark as featured</label><label className="ops-checkbox"><input type="checkbox" checked={item.visible} onChange={(event) => patch(item.id, { visible: event.target.checked })} /> Show on website</label></div></article>)}<button type="button" className="ops-button ops-button-secondary" onClick={() => update({ ...value, items: [...value.items, { id: makeId(), name: "", description: "", badge: "", priceMinor: null, priceLabel: "Contact us", currency: "PHP", priceNote: "", features: [], exclusions: [], featured: false, visible: true }] })}>+ Add offering</button></div></>;
}

function ExperiencePhotoEditor({ items, update }: { items: ExperiencePhoto[]; update: (items: ExperiencePhoto[]) => void }) {
  return <div className="ops-card-list">{items.map((item, index) => <article className="ops-item-card" key={item.id}><header><div><Thumb media={item.media} /><span className="ops-item-title"><strong>{item.title || `Gym photo ${index + 1}`}</strong><span className={`ops-visibility${item.visible ? "" : " is-hidden"}`}>{item.visible ? "Visible" : "Hidden"}</span></span></div><button type="button" className="ops-delete-button" onClick={() => { if (window.confirm("Remove this gym experience card?")) update(items.filter((entry) => entry.id !== item.id)); }}>Delete</button></header><div className="ops-editor-grid"><Field label="Card heading" value={item.title} onChange={(title) => update(items.map((entry) => entry.id === item.id ? { ...entry, title } : entry))} /><Field label="Card description" value={item.description} multiline onChange={(description) => update(items.map((entry) => entry.id === item.id ? { ...entry, description } : entry))} /><label className="ops-checkbox"><input type="checkbox" checked={item.visible} onChange={(event) => update(items.map((entry) => entry.id === item.id ? { ...entry, visible: event.target.checked } : entry))} /> Show on website</label><Field label="Photo description" value={item.media.alt} onChange={(alt) => update(items.map((entry) => entry.id === item.id ? { ...entry, media: { ...entry.media, alt } } : entry))} /><div className="ops-editor-wide"><MediaPicker label="Gym experience picture" kind="image" media={item.media} onChange={(media) => media && update(items.map((entry) => entry.id === item.id ? { ...entry, media } : entry))} /></div></div></article>)}<button type="button" className="ops-button ops-button-secondary" disabled={items.length >= 12} onClick={() => update([...items, { id: makeId(), title: "Gym experience", description: "", media: { src: "/brand/daily-habit-mark.png", alt: "" }, visible: true }])}>+ Add gym photo</button></div>;
}

function SettingsEditor({ value, update }: { value: SettingsData; update: (value: SettingsData) => void }) {
  return <><div className="ops-editor-grid"><Field label="Address" value={value.address} multiline onChange={(address) => update({ ...value, address })} /><Field label="Location description" value={value.addressCopy} multiline onChange={(addressCopy) => update({ ...value, addressCopy })} /><Field label="Nearby landmarks (one per line)" value={value.landmarks.join("\n")} multiline onChange={(landmarks) => update({ ...value, landmarks: landmarks.split("\n").map((item) => item.trim()).filter(Boolean) })} /><Field label="Operating hours" value={value.hours} multiline onChange={(hours) => update({ ...value, hours })} /><Field label="Phone" value={value.phone} type="tel" onChange={(phone) => update({ ...value, phone })} /><Field label="Email" value={value.email} type="email" onChange={(email) => update({ ...value, email })} /><Field label="Facebook page" value={value.facebook} type="url" onChange={(facebook) => update({ ...value, facebook })} /><Field label="Instagram page" value={value.instagram} type="url" onChange={(instagram) => update({ ...value, instagram })} /><Field label="Directions link" value={value.mapDirectionsUrl} type="url" onChange={(mapDirectionsUrl) => update({ ...value, mapDirectionsUrl })} hint="Leave empty to use Google Maps search for the address." /><Field label="Gym experience heading" value={value.experienceTitle} onChange={(experienceTitle) => update({ ...value, experienceTitle })} /><Field label="Gym experience description" value={value.experienceDescription} multiline onChange={(experienceDescription) => update({ ...value, experienceDescription })} /></div><h3 className="ops-subheading">Gym experience photos</h3><ExperiencePhotoEditor items={value.experiencePhotos} update={(experiencePhotos) => update({ ...value, experiencePhotos })} /><h3 className="ops-subheading">Frequently asked questions</h3><div className="ops-card-list">{value.faq.map((item, index) => <article className="ops-item-card" key={item.id}><header><strong>Question {index + 1}</strong><button type="button" className="ops-delete-button" onClick={() => { if (window.confirm("Delete this FAQ?")) update({ ...value, faq: value.faq.filter((entry) => entry.id !== item.id) }); }}>Delete</button></header><div className="ops-editor-grid"><Field label="Question" value={item.question} onChange={(question) => update({ ...value, faq: value.faq.map((entry) => entry.id === item.id ? { ...entry, question } : entry) })} /><Field label="Answer" value={item.answer} multiline onChange={(answer) => update({ ...value, faq: value.faq.map((entry) => entry.id === item.id ? { ...entry, answer } : entry) })} /></div></article>)}<button type="button" className="ops-button ops-button-secondary" onClick={() => update({ ...value, faq: [...value.faq, { id: makeId(), question: "", answer: "" }] })}>+ Add FAQ</button></div></>;
}

function InquiriesPanel({ onNewCount, sheetsUrl }: { onNewCount: (count: number) => void; sheetsUrl: string }) {
  const [leads, setLeads] = useState<Lead[]>([]); const [busy, setBusy] = useState(true); const [error, setError] = useState(""); const [query, setQuery] = useState(""); const [status, setStatus] = useState("all"); const [page, setPage] = useState(0); const [selected, setSelected] = useState<Lead | null>(null); const [saving, setSaving] = useState(false); const pageSize = 20;
  const load = useCallback(async () => { setBusy(true); setError(""); try { const response = await fetch("/api/ops/leads", { cache: "no-store" }); const body = await response.json() as { leads?: Lead[]; error?: string }; if (!response.ok) throw new Error(body.error ?? "Inquiries could not be loaded."); setLeads(body.leads ?? []); onNewCount(body.leads?.filter((lead) => lead.staffStatus === "new").length ?? 0); } catch (cause) { setError(cause instanceof Error ? cause.message : "Inquiries could not be loaded."); } finally { setBusy(false); } }, [onNewCount]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => leads.filter((lead) => (status === "all" || lead.staffStatus === status) && `${lead.name} ${lead.email} ${lead.phone} ${lead.fitnessGoal} ${lead.message}`.toLowerCase().includes(query.toLowerCase())), [leads, query, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  async function saveLead(event: FormEvent) { event.preventDefault(); if (!selected) return; const original = leads.find((lead) => lead.leadId === selected.leadId); if (!original) return; setSaving(true); setError(""); try { const response = await fetch("/api/ops/leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leadId: selected.leadId, staffStatus: selected.staffStatus, staffNotes: selected.staffNotes, expectedStatus: original.staffStatus, expectedNotes: original.staffNotes }) }); const body = await response.json() as { lead?: Lead; error?: string }; if (!response.ok || !body.lead) throw new Error(body.error ?? "The inquiry could not be saved."); const updatedLeads = leads.map((lead) => lead.leadId === body.lead?.leadId ? body.lead! : lead); setLeads(updatedLeads); onNewCount(updatedLeads.filter((lead) => lead.staffStatus === "new").length); setSelected(null); } catch (cause) { setError(cause instanceof Error ? cause.message : "The inquiry could not be saved."); } finally { setSaving(false); } }
  return <div className="ops-inquiries"><div className="ops-toolbar"><input aria-label="Search inquiries" placeholder="Search name, email, phone, or goal" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} /><select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }}><option value="all">All statuses</option>{["new", "contacted", "follow-up", "closed", "do-not-contact"].map((value) => <option key={value} value={value}>{value.replaceAll("-", " ")}</option>)}</select><button type="button" className="ops-button ops-button-secondary" onClick={() => void load()}>Refresh</button><a className="ops-button ops-button-secondary" href={sheetsUrl || "https://sheets.google.com"} target="_blank" rel="noreferrer">Open Google Sheets ↗</a></div>{error ? <p className="ops-form-error" role="alert">{error}</p> : null}{busy ? <p className="ops-empty">Loading inquiries…</p> : filtered.length === 0 ? <p className="ops-empty">{leads.length === 0 ? "No inquiries are available yet." : "No inquiries match those filters."}</p> : <><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Date</th><th>Name</th><th>Contact</th><th>Goal</th><th>Status</th><th /></tr></thead><tbody>{filtered.slice(page * pageSize, (page + 1) * pageSize).map((lead) => <tr key={lead.leadId}><td>{new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(lead.submittedAt))}</td><td><span className="ops-lead-name"><span className="ops-avatar" aria-hidden="true">{lead.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"}</span>{lead.name}</span></td><td><a href={`mailto:${lead.email}`}>{lead.email}</a>{lead.phone ? <small>{lead.phone}</small> : null}</td><td>{lead.fitnessGoal}</td><td><span className={`ops-status ops-status-${lead.staffStatus}`}>{lead.staffStatus.replaceAll("-", " ")}</span></td><td><button type="button" className="ops-text-button" onClick={() => setSelected(lead)}>Details</button></td></tr>)}</tbody></table></div><div className="ops-pagination"><span>{filtered.length} inquiries · Page {page + 1} of {pages}</span><div><button type="button" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><button type="button" disabled={page + 1 >= pages} onClick={() => setPage((current) => Math.min(pages - 1, current + 1))}>Next</button></div></div></>}{selected ? <div className="ops-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="ops-modal" role="dialog" aria-modal="true" aria-labelledby="lead-detail-heading"><header><div><span className="ops-eyebrow">Inquiry</span><h3 id="lead-detail-heading">{selected.name}</h3></div><button type="button" aria-label="Close inquiry details" onClick={() => setSelected(null)}>×</button></header><p><a href={`mailto:${selected.email}`}>{selected.email}</a>{selected.phone ? ` · ${selected.phone}` : ""}</p><p><strong>Preferred contact:</strong> {selected.preferredContactMethod}</p><p><strong>Goal:</strong> {selected.fitnessGoal}</p><p><strong>Message:</strong> {selected.message || "No message"}</p><form onSubmit={saveLead}><label className="ops-field"><span>Follow-up status</span><select value={selected.staffStatus} onChange={(event) => setSelected({ ...selected, staffStatus: event.target.value })}>{["new", "contacted", "follow-up", "closed", "do-not-contact", ...( ["new", "contacted", "follow-up", "closed", "do-not-contact"].includes(selected.staffStatus) ? [] : [selected.staffStatus] )].map((value) => <option key={value} value={value}>{value.replaceAll("-", " ")}</option>)}</select></label><Field label="Private coach notes" value={selected.staffNotes} multiline onChange={(staffNotes) => setSelected({ ...selected, staffNotes })} /><div className="ops-modal-actions"><button type="button" className="ops-button ops-button-secondary" onClick={() => setSelected(null)}>Cancel</button><button type="submit" className="ops-button ops-button-primary" disabled={saving}>{saving ? "Saving…" : "Save inquiry"}</button></div></form></section></div> : null}</div>;
}

export function OpsConsole({ ownerEmail, sheetsUrl }: { ownerEmail: string; sheetsUrl: string }) {
  const { documents, setDocuments, readiness, loading, loadError, reload } = useOpsDocs();
  const [section, setSection] = useState<Section>("overview"); const [dirty, setDirty] = useState<Set<Collection>>(new Set()); const [saving, setSaving] = useState(false); const [notice, setNotice] = useState(""); const [saveError, setSaveError] = useState(""); const [newLeadCount, setNewLeadCount] = useState(0);
  useEffect(() => { if (dirty.size === 0) return; const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; }; window.addEventListener("beforeunload", guard); return () => window.removeEventListener("beforeunload", guard); }, [dirty]);
  useEffect(() => { void fetch("/api/ops/leads?summary=1", { cache: "no-store" }).then(async (response) => { if (response.ok) { const body = await response.json() as { newCount?: number }; setNewLeadCount(body.newCount ?? 0); } }).catch(() => undefined); }, []);
  const update = useCallback(<K extends Collection,>(key: K, transform: (value: Payloads[K]) => Payloads[K]) => {
    setDocuments((current) => {
      const document = current?.[key];
      if (!current || !document) return current;
      return { ...current, [key]: { ...document, payload: transform(document.payload) } } as Documents;
    });
    setDirty((current) => new Set(current).add(key)); setNotice("");
  }, [setDocuments]);
  async function save<K extends Collection>(key: K) {
    const document = documents?.[key]; if (!document) return;
    setSaving(true); setSaveError(""); setNotice("");
    try {
      const response = await fetch(`/api/ops/content/${key}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payload: document.payload, revision: document.revision }) });
      const body = await response.json() as { revision?: number; error?: string };
      if (!response.ok || typeof body.revision !== "number") throw new Error(body.error ?? "Changes could not be saved.");
      setDocuments((current) => current?.[key] ? { ...current, [key]: { ...current[key], revision: body.revision! } } as Documents : current);
      setDirty((current) => { const next = new Set(current); next.delete(key); return next; });
      setNotice(readiness?.publishingEnabled ? "Changes saved and live on the website." : "Changes saved. Public website publishing is disabled until setup is complete.");
    } catch (error) { setSaveError(error instanceof Error ? error.message : "Changes could not be saved. Your edits are still here."); }
    finally { setSaving(false); }
  }
  async function logout() { await fetch("/api/auth/sign-out", { method: "POST" }); window.location.assign("/ops/login"); }
  const navLabel = navigation.find((item) => item.id === section)?.label ?? "Operations";
  const hasDirty = [...dirty].length > 0;
  function navigate(next: Section) {
    if (hasDirty && !window.confirm("You have unsaved changes. Discard them and leave this section?")) return;
    if (hasDirty) { setDirty(new Set()); void reload(); }
    setSection(next);
  }
  let activeContent: ReactNode = null;
  if (documents?.hero && section === "hero") activeContent = <HeroEditor value={documents.hero.payload} update={(value) => update("hero", () => value)} />;
  if (documents?.coaches && section === "coaches") activeContent = <CoachEditor items={documents.coaches.payload.items} update={(items) => update("coaches", (value) => ({ ...value, items }))} />;
  if (documents?.community && section === "community") activeContent = <CommunityEditor items={documents.community.payload.items} update={(items) => update("community", (value) => ({ ...value, items }))} />;
  if (documents?.offerings && section === "offerings") activeContent = <OfferingEditor value={documents.offerings.payload} update={(value) => update("offerings", () => value)} />;
  if (documents?.settings && section === "settings") activeContent = <SettingsEditor value={documents.settings.payload} update={(value) => update("settings", () => value)} />;
  if (section === "overview") {
    const tileMedia: Partial<Record<Section, Media | null | undefined>> = {
      hero: documents?.hero?.payload.poster,
      coaches: documents?.coaches?.payload.items.find((item) => item.visible)?.media,
      community: documents?.community?.payload.items.find((item) => item.visible)?.media,
      settings: documents?.settings?.payload.experiencePhotos.find((item) => item.visible)?.media,
    };
    const tileCount: Partial<Record<Section, string>> = {
      coaches: documents?.coaches ? `${documents.coaches.payload.items.filter((item) => item.visible).length} live` : undefined,
      community: documents?.community ? `${documents.community.payload.items.filter((item) => item.visible).length} photos` : undefined,
      offerings: documents?.offerings ? `${documents.offerings.payload.items.filter((item) => item.visible).length} plans` : undefined,
    };
    activeContent = <div className="ops-overview">
      <article className="ops-overview-count">
        <span className="ops-eyebrow">Follow up</span>
        <strong>{newLeadCount}</strong>
        <p>{newLeadCount === 1 ? "new inquiry" : "new inquiries"}</p>
        <button type="button" className="ops-button ops-button-primary" onClick={() => navigate("inquiries")}>Open inquiries<Icon>arrow_forward</Icon></button>
      </article>
      <div className="ops-overview-links">
        {navigation.filter((item) => !["overview", "inquiries"].includes(item.id)).map((item, index) => {
          const media = tileMedia[item.id];
          return <button type="button" key={item.id} className={media?.src ? "has-media" : ""} style={{ "--i": index } as CSSProperties} onClick={() => navigate(item.id)}>
            {media?.src ? <Image src={media.src} alt="" fill sizes="(max-width: 640px) 100vw, 25vw" unoptimized /> : null}
            <Icon>{item.icon}</Icon>
            <span><b>{item.label}</b><small>{tileCount[item.id] ?? item.blurb}</small></span>
            <Icon>arrow_forward</Icon>
          </button>;
        })}
      </div>
    </div>;
  }
  if (section === "inquiries") activeContent = <InquiriesPanel onNewCount={setNewLeadCount} sheetsUrl={sheetsUrl} />;
  const collection = isCollection(section) ? section : null;
  const sectionReady = collection ? Boolean(documents?.[collection]) : true;
  const hasSetupIssues = Boolean(readiness && (readiness.missing.length || readiness.invalid.length));
  const incompleteDescription = readiness ? [readiness.missing.length ? `Missing: ${readiness.missing.join(", ")}.` : "", readiness.invalid.length ? `Invalid: ${readiness.invalid.join(", ")}.` : ""].filter(Boolean).join(" ") : "";
  return <div className="ops-frame"><aside className="ops-sidebar"><a href="/ops" className="ops-brand"><Image src="/brand/daily-habit-mark.png" width={42} height={42} alt="" /><span><b>Daily Habit</b><small>Owner</small></span></a><nav aria-label="Owner operations">{navigation.map((item) => <button type="button" key={item.id} className={section === item.id ? "is-active" : ""} onClick={() => navigate(item.id)}><Icon>{item.icon}</Icon>{item.label}{item.id === "inquiries" && newLeadCount > 0 ? <span className="ops-nav-count">{newLeadCount}</span> : null}</button>)}</nav><div className="ops-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer"><Icon>open_in_new</Icon>View website</a><button type="button" onClick={() => void logout()}><Icon>logout</Icon>Sign out</button></div></aside><main className="ops-main"><header className="ops-topbar"><span className="ops-status-dot" aria-hidden="true" /><span className="ops-owner-email">Signed in as <b>{ownerEmail}</b></span></header><div className="ops-content"><div className="ops-page-heading"><div><span className="ops-eyebrow">{section === "overview" ? null : <b>{String(navigation.findIndex((item) => item.id === section)).padStart(2, "0")}</b>}Owner workspace</span><h1>{navLabel}</h1><p>{navigation.find((item) => item.id === section)?.blurb}</p></div>{section === "overview" ? <a className="ops-button ops-button-secondary" href="/" target="_blank" rel="noreferrer">View website<Icon>north_east</Icon></a> : null}</div>{loadError ? <div className="ops-alert ops-alert-error" role="alert"><span>{loadError}</span><button type="button" className="ops-text-button" onClick={() => void reload()}>Try again</button></div> : null}{hasSetupIssues ? <div className="ops-alert ops-alert-error" role="status"><span>Some website sections need setup. {incompleteDescription} The dashboard and inquiries are still available. Your developer can finish setup with <code>npm run db:migrate</code> and <code>npm run ops:seed</code>.</span><button type="button" className="ops-text-button" onClick={() => void reload()}>Try again</button></div> : null}{readiness && !readiness.publishingEnabled ? <div className="ops-alert" role="status"><span>Website publishing is disabled. Saved edits will not appear publicly until setup is validated and the developer enables database publishing.</span></div> : null}{loading ? <div className="ops-empty">Loading website content…</div> : null}{collection && !sectionReady && !loading && !loadError ? <div className="ops-alert ops-alert-error" role="alert"><span>{readiness?.invalid.includes(collection) ? "This section has saved content that needs repair." : "This section has not been initialized."} Ask your developer to run the documented content setup, then reload.</span></div> : null}{documents && (activeContent || section === "overview" || section === "inquiries") ? <section className={`ops-panel ops-panel-${section}`} key={section} aria-label={navLabel}>{activeContent}</section> : null}{saveError ? <p className="ops-form-error" role="alert">{saveError}</p> : null}{collection && sectionReady ? <div className={`ops-savebar${dirty.has(collection) ? " is-dirty" : ""}`}><span role="status">{saving ? "Saving…" : dirty.has(collection) ? "Unsaved changes" : notice || "All changes saved"}</span><button type="button" className="ops-button ops-button-primary" disabled={saving || !dirty.has(collection)} onClick={() => void save(collection)}>{saving ? "Saving…" : "Save changes"}</button></div> : notice ? <p className="ops-save-success" role="status">{notice}</p> : null}</div></main></div>;
}
