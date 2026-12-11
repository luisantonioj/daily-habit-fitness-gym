"use client";

import Image from "next/image";
import { CSSProperties, FormEvent, ReactNode, useCallback, useEffect, useId, useMemo, useState } from "react";
import { CONTENT_COLLECTIONS, contentPayloadSchemas, type ContentCollection, type ContentPayload } from "@/lib/ops/content-validation";

type Collection = ContentCollection;
type Media = { src: string; alt: string; publicId?: string; resourceType?: "image" | "video"; width?: number; height?: number; duration?: number };
type HeroData = ContentPayload<"hero">;
type Coach = ContentPayload<"coaches">["items"][number];
type CommunityPhoto = ContentPayload<"community">["items"][number];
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

function MediaPicker({ label, kind, media, onChange, removable = true }: { label: string; kind: "image" | "video"; media: Media | null; onChange: (value: Media | null) => void; removable?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("Uploading…");
  const [error, setError] = useState("");
  const inputId = `ops-media-${useId()}`;
  return <div className="ops-media-picker">
    <span className="ops-media-label">{label}</span>
    <div className={`ops-media-frame${kind === "video" ? " is-video" : ""}`}>
      {media?.src ? (kind === "video" ? <video src={media.src} controls muted playsInline /> : <Image src={media.src} alt={media.alt} fill sizes="22rem" unoptimized />) : <span className="ops-media-empty"><Icon>{kind === "video" ? "movie" : "image"}</Icon>No {kind}</span>}
      {busy ? <span className="ops-media-busy" role="status">{progress}</span> : null}
    </div>
    <div className="ops-media-actions">
      <label htmlFor={inputId} className={`ops-button ops-button-secondary ops-button-sm${busy ? " is-disabled" : ""}`}><Icon>upload</Icon>{media?.src ? "Replace" : "Upload"}</label>
      <input id={inputId} className="sr-only" type="file" accept={kind === "image" ? "image/*" : "video/*"} disabled={busy} onChange={async (event) => {
        const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setBusy(true); setProgress("Uploading…"); setError("");
        try { const next = await uploadMedia(file, setProgress); if (next.resourceType !== kind) throw new Error(`Choose a ${kind} file.`); onChange(next); }
        catch (cause) { setProgress("Failed"); setError(cause instanceof Error ? cause.message : "Upload failed."); }
        finally { setBusy(false); input.value = ""; }
      }} />
      {media?.src && removable ? <button type="button" className="ops-text-button" onClick={() => onChange(null)}>Remove</button> : null}
    </div>
    {error ? <span className="ops-form-error" role="alert">{error}</span> : null}
  </div>;
}

function Field({ label, value, onChange, multiline = false, type = "text", hint, rows = 3, wide = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; hint?: string; rows?: number; wide?: boolean }) {
  const id = `ops-field-${useId()}`;
  return <div className={`ops-field${wide ? " ops-editor-wide" : ""}`}><label htmlFor={id}>{label}</label>{multiline ? <textarea id={id} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} /> : <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} />}{hint ? <small>{hint}</small> : null}</div>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="ops-toggle"><input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span aria-hidden="true" />{label}</label>;
}

type ListItem = { id: string; visible?: boolean };
/**
 * List-and-editor layout: a compact list (or photo grid) on the left and the
 * selected item's fields on the right, so only one item's form is open at a time.
 */
function ListEditor<T extends ListItem>({ items, update, itemLabel, describe, thumb, renderEditor, create, addLabel, layout = "list", max }: {
  items: T[]; update: (items: T[]) => void; itemLabel: string;
  describe: (item: T, index: number) => { title: string; subtitle?: string };
  thumb?: (item: T) => ReactNode; renderEditor: (item: T, patch: (change: Partial<T>) => void) => ReactNode;
  create: () => T; addLabel: string; layout?: "list" | "grid"; max?: number;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const index = Math.max(0, items.findIndex((item) => item.id === selectedId));
  const selected = items[index];
  const patch = (change: Partial<T>) => selected && update(items.map((item) => item.id === selected.id ? { ...item, ...change } : item));
  const move = (direction: -1 | 1) => { const target = index + direction; if (target < 0 || target >= items.length) return; const next = [...items]; [next[index], next[target]] = [next[target], next[index]]; update(next); };
  const add = () => { const item = create(); update([...items, item]); setSelectedId(item.id); };
  const remove = () => { if (!selected) return; const { title } = describe(selected, index); if (!window.confirm(`Delete ${title || `this ${itemLabel}`}?`)) return; const next = items.filter((item) => item.id !== selected.id); update(next); setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? null); };
  return <div className={`ops-split ops-split-${layout}`}>
    <div className="ops-split-list">
      <div className="ops-split-list-head"><span>{items.length} {items.length === 1 ? itemLabel : `${itemLabel}s`}</span><button type="button" className="ops-button ops-button-secondary ops-button-sm" disabled={max !== undefined && items.length >= max} onClick={add}><Icon>add</Icon>{addLabel}</button></div>
      <ul role="listbox" aria-label={`${itemLabel}s`}>
        {items.map((item, itemIndex) => { const { title, subtitle } = describe(item, itemIndex); return <li key={item.id}>
          <button type="button" role="option" aria-selected={item.id === selected?.id} className={item.id === selected?.id ? "is-selected" : ""} onClick={() => setSelectedId(item.id)} title={title}>
            {thumb ? thumb(item) : null}
            {layout === "list" ? <span className="ops-split-text"><b>{title || `New ${itemLabel}`}</b>{subtitle ? <small>{subtitle}</small> : null}</span> : <span className="sr-only">{title}</span>}
            {item.visible === undefined ? null : <i className={`ops-dot${item.visible ? "" : " is-off"}`} aria-label={item.visible ? "Visible" : "Hidden"} />}
          </button>
        </li>; })}
      </ul>
    </div>
    {selected ? <div className="ops-split-editor" key={selected.id}>
      <header>
        <strong>{describe(selected, index).title || `New ${itemLabel}`}</strong>
        <div className="ops-item-actions">
          <button type="button" aria-label={`Move ${itemLabel} up`} disabled={index === 0} onClick={() => move(-1)}><Icon>arrow_upward</Icon></button>
          <button type="button" aria-label={`Move ${itemLabel} down`} disabled={index === items.length - 1} onClick={() => move(1)}><Icon>arrow_downward</Icon></button>
          <button type="button" className="ops-delete-button" onClick={remove}><Icon>delete</Icon>Delete</button>
        </div>
      </header>
      {renderEditor(selected, patch)}
    </div> : <div className="ops-split-editor ops-empty">Nothing here yet. Use “{addLabel}” to create one.</div>}
  </div>;
}

function HeroEditor({ value, update }: { value: HeroData; update: (value: HeroData) => void }) {
  return <div className="ops-hero-grid">
    <MediaPicker label="Desktop video" kind="video" media={value.desktopVideo} onChange={(desktopVideo) => update({ ...value, desktopVideo })} />
    <MediaPicker label="Phone video (optional)" kind="video" media={value.mobileVideo} onChange={(mobileVideo) => update({ ...value, mobileVideo })} />
    <div className="ops-stack">
      <MediaPicker label="Poster image" kind="image" media={value.poster} onChange={(poster) => update({ ...value, poster })} />
      {value.poster ? <Field label="Poster description" value={value.poster.alt} onChange={(alt) => update({ ...value, poster: value.poster ? { ...value.poster, alt } : null })} /> : null}
    </div>
    <p className="ops-note ops-editor-wide"><Icon>info</Icon>Videos up to 60 seconds. Phones use the desktop video when no phone video is set; the poster shows while loading or for visitors who turn off motion.</p>
  </div>;
}

const coachThumb = (coach: Coach) => <Thumb media={coach.media} />;
function CoachEditor({ items, update }: { items: Coach[]; update: (items: Coach[]) => void }) {
  return <ListEditor items={items} update={update} itemLabel="coach" addLabel="Add coach" thumb={coachThumb}
    describe={(coach) => ({ title: coach.name, subtitle: coach.role || coach.note })}
    create={() => ({ id: makeId(), name: "", role: "", biography: "", specialties: "", quote: "", note: "", media: { src: "/brand/daily-habit-mark.png", alt: "" }, visible: true })}
    renderEditor={(coach, patch) => <div className="ops-item-layout">
      <MediaPicker label="Portrait" kind="image" media={coach.media} removable={false} onChange={(media) => media && patch({ media })} />
      <div className="ops-editor-grid">
        <Field label="Name" value={coach.name} onChange={(name) => patch({ name })} />
        <Field label="Role" value={coach.role} onChange={(role) => patch({ role })} />
        <Field label="Quote" value={coach.quote} multiline rows={2} wide onChange={(quote) => patch({ quote })} />
        <Field label="Coaching note" value={coach.note} onChange={(note) => patch({ note })} />
        <Field label="Specialties" value={coach.specialties} onChange={(specialties) => patch({ specialties })} />
        <Field label="Biography" value={coach.biography} multiline rows={2} wide onChange={(biography) => patch({ biography })} />
        <Field label="Portrait description (for screen readers)" value={coach.media.alt} wide onChange={(alt) => patch({ media: { ...coach.media, alt } })} />
        <Toggle label="Show on website" checked={coach.visible} onChange={(visible) => patch({ visible })} />
      </div>
    </div>} />;
}

const photoThumb = (photo: CommunityPhoto) => <span className="ops-grid-thumb">{photo.media.src ? <Image src={photo.media.src} alt="" fill sizes="6rem" unoptimized /> : <Icon>image</Icon>}</span>;
function CommunityEditor({ items, update }: { items: CommunityPhoto[]; update: (items: CommunityPhoto[]) => void }) {
  return <ListEditor items={items} update={update} itemLabel="photo" addLabel="Add photo" layout="grid" thumb={photoThumb}
    describe={(photo, index) => ({ title: photo.caption || `Photo ${index + 1}` })}
    create={() => ({ id: makeId(), media: { src: "/brand/daily-habit-mark.png", alt: "" }, caption: "", visible: true })}
    renderEditor={(photo, patch) => <div className="ops-item-layout ops-item-layout-photo">
      <MediaPicker label="Photo" kind="image" media={photo.media} removable={false} onChange={(media) => media && patch({ media })} />
      <div className="ops-stack">
        <Field label="Caption" value={photo.caption} onChange={(caption) => patch({ caption })} />
        <Field label="Description (for screen readers)" value={photo.media.alt} multiline rows={3} onChange={(alt) => patch({ media: { ...photo.media, alt } })} />
        <Toggle label="Show on website" checked={photo.visible} onChange={(visible) => patch({ visible })} />
      </div>
    </div>} />;
}

const lines = (value: string) => value.split("\n").map((entry) => entry.trim()).filter(Boolean);
function OfferingEditor({ value, update }: { value: Payloads["offerings"]; update: (value: Payloads["offerings"]) => void }) {
  return <div className="ops-stack ops-stack-lg">
    <details className="ops-collapse">
      <summary><Icon>tune</Icon>Section text<small>{value.title}</small></summary>
      <div className="ops-editor-grid"><Field label="Section title" value={value.title} onChange={(title) => update({ ...value, title })} /><Field label="Pricing note" value={value.note} onChange={(note) => update({ ...value, note })} /><Field label="Section description" value={value.description} multiline rows={2} wide onChange={(description) => update({ ...value, description })} /></div>
    </details>
    <ListEditor items={value.items} update={(items) => update({ ...value, items })} itemLabel="plan" addLabel="Add plan"
      thumb={(item) => <span className="ops-thumb ops-thumb-icon" aria-hidden="true"><Icon>{item.featured ? "star" : "sell"}</Icon></span>}
      describe={(item) => ({ title: item.name, subtitle: item.priceMinor !== null ? `₱${(item.priceMinor / 100).toLocaleString("en-PH")}` : item.priceLabel })}
      create={() => ({ id: makeId(), name: "", description: "", badge: "", priceMinor: null, priceLabel: "Contact us", currency: "PHP", priceNote: "", features: [], exclusions: [], featured: false, visible: true })}
      renderEditor={(item, patch) => <div className="ops-editor-grid ops-editor-grid-3">
        <Field label="Plan name" value={item.name} onChange={(name) => patch({ name })} />
        <Field label="Price (PHP)" type="number" value={item.priceMinor === null ? "" : String(item.priceMinor / 100)} onChange={(price) => patch({ priceMinor: price.trim() ? Math.round(Number(price) * 100) : null, priceLabel: price.trim() ? "" : item.priceLabel })} hint="Empty shows the label instead" />
        <Field label="Price label" value={item.priceLabel} onChange={(priceLabel) => patch({ priceLabel, priceMinor: null })} hint="e.g. Standard, Contact us" />
        <Field label="Badge" value={item.badge} onChange={(badge) => patch({ badge })} />
        <Field label="Billing note" value={item.priceNote} onChange={(priceNote) => patch({ priceNote })} />
        <div className="ops-toggles"><Toggle label="Featured" checked={item.featured} onChange={(featured) => patch({ featured })} /><Toggle label="Show on website" checked={item.visible} onChange={(visible) => patch({ visible })} /></div>
        <Field label="Description" value={item.description} multiline rows={2} wide onChange={(description) => patch({ description })} />
        <Field label="Included (one per line)" value={item.features.join("\n")} multiline rows={5} onChange={(features) => patch({ features: lines(features) })} />
        <Field label="Not included (one per line)" value={item.exclusions.join("\n")} multiline rows={5} onChange={(exclusions) => patch({ exclusions: lines(exclusions) })} />
      </div>} />
  </div>;
}

const settingsTabs = [
  { id: "contact", label: "Contact & hours", icon: "call" },
  { id: "photos", label: "Gym photos", icon: "photo_camera" },
  { id: "faq", label: "FAQ", icon: "help" },
] as const;
function SettingsEditor({ value, update }: { value: SettingsData; update: (value: SettingsData) => void }) {
  const [tab, setTab] = useState<(typeof settingsTabs)[number]["id"]>("contact");
  return <div className="ops-stack ops-stack-lg">
    <div className="ops-tabs" role="tablist" aria-label="Website settings">
      {settingsTabs.map((item) => <button type="button" role="tab" key={item.id} aria-selected={tab === item.id} className={tab === item.id ? "is-active" : ""} onClick={() => setTab(item.id)}><Icon>{item.icon}</Icon>{item.label}</button>)}
    </div>
    {tab === "contact" ? <div className="ops-settings-grid">
      <fieldset className="ops-fieldset"><legend>Reach us</legend>
        <Field label="Phone" value={value.phone} type="tel" onChange={(phone) => update({ ...value, phone })} />
        <Field label="Email" value={value.email} type="email" onChange={(email) => update({ ...value, email })} />
        <Field label="Facebook page" value={value.facebook} type="url" onChange={(facebook) => update({ ...value, facebook })} />
        <Field label="Instagram page" value={value.instagram} type="url" onChange={(instagram) => update({ ...value, instagram })} />
      </fieldset>
      <fieldset className="ops-fieldset"><legend>Visit</legend>
        <Field label="Operating hours" value={value.hours} onChange={(hours) => update({ ...value, hours })} />
        <Field label="Address" value={value.address} multiline rows={2} onChange={(address) => update({ ...value, address })} />
        <Field label="Nearby landmarks (one per line)" value={value.landmarks.join("\n")} multiline rows={3} onChange={(landmarks) => update({ ...value, landmarks: lines(landmarks) })} />
        <Field label="Directions link" value={value.mapDirectionsUrl} type="url" onChange={(mapDirectionsUrl) => update({ ...value, mapDirectionsUrl })} hint="Empty uses a Google Maps search for the address." />
        <Field label="Location description" value={value.addressCopy} multiline rows={2} onChange={(addressCopy) => update({ ...value, addressCopy })} />
      </fieldset>
    </div> : null}
    {tab === "photos" ? <>
      <div className="ops-editor-grid"><Field label="Section heading" value={value.experienceTitle} onChange={(experienceTitle) => update({ ...value, experienceTitle })} /><Field label="Section description" value={value.experienceDescription} onChange={(experienceDescription) => update({ ...value, experienceDescription })} /></div>
      <ListEditor items={value.experiencePhotos} update={(experiencePhotos) => update({ ...value, experiencePhotos })} itemLabel="gym photo" addLabel="Add photo" max={12}
        thumb={(item) => <Thumb media={item.media} />} describe={(item, index) => ({ title: item.title || `Gym photo ${index + 1}` })}
        create={() => ({ id: makeId(), title: "Gym experience", description: "", media: { src: "/brand/daily-habit-mark.png", alt: "" }, visible: true })}
        renderEditor={(item, patch) => <div className="ops-item-layout">
          <MediaPicker label="Photo" kind="image" media={item.media} removable={false} onChange={(media) => media && patch({ media })} />
          <div className="ops-editor-grid">
            <Field label="Heading" value={item.title} wide onChange={(title) => patch({ title })} />
            <Field label="Description" value={item.description} multiline rows={3} wide onChange={(description) => patch({ description })} />
            <Field label="Photo description (for screen readers)" value={item.media.alt} wide onChange={(alt) => patch({ media: { ...item.media, alt } })} />
            <Toggle label="Show on website" checked={item.visible} onChange={(visible) => patch({ visible })} />
          </div>
        </div>} />
    </> : null}
    {tab === "faq" ? <ListEditor items={value.faq} update={(faq) => update({ ...value, faq })} itemLabel="question" addLabel="Add question"
      describe={(item, index) => ({ title: item.question || `Question ${index + 1}` })}
      create={() => ({ id: makeId(), question: "", answer: "" })}
      renderEditor={(item, patch) => <div className="ops-stack">
        <Field label="Question" value={item.question} onChange={(question) => patch({ question })} />
        <Field label="Answer" value={item.answer} multiline rows={6} onChange={(answer) => patch({ answer })} />
      </div>} /> : null}
  </div>;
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
  const [recentLeads, setRecentLeads] = useState<Lead[] | null>(null);
  useEffect(() => { void fetch("/api/ops/leads?summary=1", { cache: "no-store" }).then(async (response) => { if (response.ok) { const body = await response.json() as { newCount?: number }; setNewLeadCount(body.newCount ?? 0); } }).catch(() => undefined); }, []);
  useEffect(() => {
    if (section !== "overview") return;
    void fetch("/api/ops/leads", { cache: "no-store" }).then(async (response) => { const body = await response.json() as { leads?: Lead[] }; setRecentLeads(response.ok ? [...(body.leads ?? [])].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6) : []); }).catch(() => setRecentLeads([]));
  }, [section]);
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
    const stats = [
      { id: "coaches" as Section, label: "Coaches live", value: documents?.coaches?.payload.items.filter((item) => item.visible).length },
      { id: "community" as Section, label: "Gallery photos", value: documents?.community?.payload.items.filter((item) => item.visible).length },
      { id: "offerings" as Section, label: "Plans", value: documents?.offerings?.payload.items.filter((item) => item.visible).length },
      { id: "settings" as Section, label: "FAQ answers", value: documents?.settings?.payload.faq.length },
    ];
    activeContent = <div className="ops-overview">
      <button type="button" className="ops-overview-count" onClick={() => navigate("inquiries")}>
        <span><strong>{newLeadCount}</strong>{newLeadCount === 1 ? "new inquiry" : "new inquiries"}</span>
        <span className="ops-overview-cta">Open inquiries<Icon>arrow_forward</Icon></span>
      </button>
      {stats.map((stat) => <button type="button" key={stat.label} className="ops-stat" onClick={() => navigate(stat.id)}><strong>{stat.value ?? "–"}</strong><span>{stat.label}</span></button>)}
      <section className="ops-overview-recent" aria-labelledby="ops-recent-title">
        <header><h2 id="ops-recent-title">Latest inquiries</h2><button type="button" className="ops-text-button" onClick={() => navigate("inquiries")}>See all</button></header>
        {recentLeads === null ? <p className="ops-empty">Loading…</p> : recentLeads.length === 0 ? <p className="ops-empty">No inquiries yet.</p> : <ul>{recentLeads.map((lead) => <li key={lead.leadId}>
          <span className="ops-avatar" aria-hidden="true">{lead.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"}</span>
          <span className="ops-recent-text"><b>{lead.name}</b><small>{lead.fitnessGoal || lead.email}</small></span>
          <time dateTime={lead.submittedAt}>{new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" }).format(new Date(lead.submittedAt))}</time>
          <span className={`ops-status ops-status-${lead.staffStatus}`}>{lead.staffStatus.replaceAll("-", " ")}</span>
        </li>)}</ul>}
      </section>
      <nav className="ops-overview-links" aria-label="Edit website sections">
        {navigation.filter((item) => !["overview", "inquiries"].includes(item.id)).map((item, index) => {
          const media = tileMedia[item.id];
          return <button type="button" key={item.id} className={media?.src ? "has-media" : ""} style={{ "--i": index } as CSSProperties} onClick={() => navigate(item.id)}>
            {media?.src ? <Image src={media.src} alt="" fill sizes="(max-width: 640px) 50vw, 12rem" unoptimized /> : null}
            <Icon>{item.icon}</Icon>
            <span><b>{item.label}</b><small>{tileCount[item.id] ?? item.blurb}</small></span>
          </button>;
        })}
      </nav>
    </div>;
  }
  if (section === "inquiries") activeContent = <InquiriesPanel onNewCount={setNewLeadCount} sheetsUrl={sheetsUrl} />;
  const collection = isCollection(section) ? section : null;
  const sectionReady = collection ? Boolean(documents?.[collection]) : true;
  const hasSetupIssues = Boolean(readiness && (readiness.missing.length || readiness.invalid.length));
  const incompleteDescription = readiness ? [readiness.missing.length ? `Missing: ${readiness.missing.join(", ")}.` : "", readiness.invalid.length ? `Invalid: ${readiness.invalid.join(", ")}.` : ""].filter(Boolean).join(" ") : "";
  const saveControl = collection && sectionReady ? <div className={`ops-savebar${dirty.has(collection) ? " is-dirty" : ""}`}><span role="status">{saving ? "Saving…" : dirty.has(collection) ? "Unsaved changes" : notice || "All changes saved"}</span><button type="button" className="ops-button ops-button-primary" disabled={saving || !dirty.has(collection)} onClick={() => void save(collection)}><Icon>check</Icon>{saving ? "Saving…" : "Save"}</button></div> : null;
  return <div className="ops-frame">
    <aside className="ops-sidebar">
      <a href="/ops" className="ops-brand"><Image src="/brand/daily-habit-mark.png" width={36} height={36} alt="" /><span><b>Daily Habit</b><small>Owner</small></span></a>
      <nav aria-label="Owner operations">{navigation.map((item) => <button type="button" key={item.id} className={section === item.id ? "is-active" : ""} aria-current={section === item.id ? "page" : undefined} onClick={() => navigate(item.id)} title={item.label}><Icon>{item.icon}</Icon><span className="ops-nav-label">{item.label}</span>{item.id === "inquiries" && newLeadCount > 0 ? <span className="ops-nav-count">{newLeadCount}</span> : null}</button>)}</nav>
      <div className="ops-sidebar-bottom">
        <span className="ops-owner-email" title={ownerEmail}><span className="ops-status-dot" aria-hidden="true" /><span className="ops-nav-label">{ownerEmail}</span></span>
        <a href="/" target="_blank" rel="noreferrer" title="View website"><Icon>open_in_new</Icon><span className="ops-nav-label">View website</span></a>
        <button type="button" onClick={() => void logout()} title="Sign out"><Icon>logout</Icon><span className="ops-nav-label">Sign out</span></button>
      </div>
    </aside>
    <main className="ops-main">
      <header className="ops-topbar">
        <div className="ops-topbar-title"><h1>{navLabel}</h1><p>{navigation.find((item) => item.id === section)?.blurb}</p></div>
        {saveControl ?? (section === "overview" ? <a className="ops-button ops-button-secondary ops-button-sm" href="/" target="_blank" rel="noreferrer">View website<Icon>north_east</Icon></a> : null)}
      </header>
      <div className="ops-content">
        {loadError ? <div className="ops-alert ops-alert-error" role="alert"><span>{loadError}</span><button type="button" className="ops-text-button" onClick={() => void reload()}>Try again</button></div> : null}
        {hasSetupIssues ? <div className="ops-alert ops-alert-error" role="status"><span>Some website sections need setup. {incompleteDescription} The dashboard and inquiries are still available. Your developer can finish setup with <code>npm run db:migrate</code> and <code>npm run ops:seed</code>.</span><button type="button" className="ops-text-button" onClick={() => void reload()}>Try again</button></div> : null}
        {readiness && !readiness.publishingEnabled ? <div className="ops-alert" role="status"><span>Website publishing is off. Saved edits won’t appear publicly until your developer turns it on.</span></div> : null}
        {loading ? <div className="ops-empty">Loading website content…</div> : null}
        {collection && !sectionReady && !loading && !loadError ? <div className="ops-alert ops-alert-error" role="alert"><span>{readiness?.invalid.includes(collection) ? "This section has saved content that needs repair." : "This section has not been initialized."} Ask your developer to run the documented content setup, then reload.</span></div> : null}
        {saveError ? <p className="ops-form-error" role="alert">{saveError}</p> : null}
        {documents && (activeContent || section === "overview" || section === "inquiries") ? <section className={`ops-panel ops-panel-${section}`} key={section} aria-label={navLabel}>{activeContent}</section> : null}
        {!saveControl && notice ? <p className="ops-save-success" role="status">{notice}</p> : null}
      </div>
    </main>
  </div>;
}
