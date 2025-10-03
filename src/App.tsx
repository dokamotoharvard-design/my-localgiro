import React, { useMemo, useState, useEffect } from "react";

/*************************************************
 * LocalGiro – Phase 1 MVP (Clean Build)
 * - Fix: ReferenceError: page is not defined (Card no longer touches page)
 * - Fix: Unterminated string in tests + restored full file
 * - UX: Guardar (heart + label, no frame), bigger Ver detalles
 * - Auth: email code, password update, landlord KYC
 * - Publicar gating by KYC, About page, Payments stub
 * - Details: contact + share organized, reviews present
 * - Account: inbox, notifications, contacted listings
 * - Tests: keep sanity tests + add price sort test
 *************************************************/

/**************** Utilities ****************/
function svgPlaceholder(text: string, color: string) {
  const w = 1600, h = 1000;
  const bg = encodeURIComponent(color);
  const label = encodeURIComponent(text);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>
    <rect width='100%' height='100%' fill='${bg}'/>
    <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='56' font-family='Arial, sans-serif' fill='white'>${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${svg}`;
}
const colors = ["#2563eb", "#0ea5e9", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#475569"];

/**************** Types ****************/
interface Coords { lat: number; lng: number }
interface Listing {
  id: string;
  category: string;
  title: string;
  city: string;
  area: string;
  price: number;
  size: number;
  coords: Coords;
  description: string;
  verified?: boolean;
  isExample?: boolean;
  featured?: boolean;
  images: string[];
  photos?: string[];
  footTraffic?: "Bajo" | "Medio" | "Alto";
  utilities?: string[];
  transport?: string[];
  status?: "draft" | "published";
  ownerId?: string;
}
interface User {
  id: string;
  name: string;
  role: "landlord" | "seeker";
  email: string;
  emailVerified?: boolean;
  kycVerified?: boolean;
}

/**************** Mock Data ****************/
const BASE: Omit<Listing, "images">[] = [
  { id:"cdmx-roma-1", category:"Pequeños", title:"Local para Café en Roma Norte", city:"CDMX", area:"Roma Norte", price:38000, size:42, coords:{lat:19.4187,lng:-99.1596}, description:"Espacio ideal para cafetería boutique con alto flujo peatonal.", verified:true, featured:true, footTraffic:"Alto", transport:["Metro Sevilla (10 min)", "EcoBici"], utilities:["Agua","Luz","Drenaje"], status:"published" },
  { id:"gdl-provi-3", category:"Pequeños", title:"Dark kitchen en Providencia", city:"Guadalajara", area:"Providencia", price:22000, size:55, coords:{lat:20.6898,lng:-103.3857}, description:"Espacio adaptado para dark kitchen, fácil acceso para repartidores.", verified:true, footTraffic:"Medio", utilities:["Luz","Gas"], transport:["Rutas 78/622"], status:"published" },
  { id:"gdl-andares-6", category:"Pequeños", title:"Local comercial en Andares (ideal café)", city:"Guadalajara", area:"Andares", price:68000, size:60, coords:{lat:20.7094,lng:-103.4122}, description:"Excelente flujo en Andares; ideal para café o pastelería.", isExample:true, footTraffic:"Alto", status:"published" },
  { id:"cdmx-centro-7", category:"Pequeños", title:"Local económico cerca del Centro", city:"CDMX", area:"Centro", price:16000, size:35, coords:{lat:19.4353,lng:-99.1393}, description:"Ideal concepto coffee-to-go o cold kitchen.", isExample:true, footTraffic:"Medio", status:"published" },
  { id:"cdmx-condesa-2", category:"Restaurantes", title:"Restaurante con terraza en Condesa", city:"CDMX", area:"Condesa", price:78000, size:86, coords:{lat:19.4117,lng:-99.1759}, description:"Restaurante en esquina con terraza; viable licencia de alcohol.", verified:true, featured:true, footTraffic:"Alto", transport:["Metro Chilpancingo"], utilities:["Agua","Luz","Gas"], status:"published" },
  { id:"mty-sp-4", category:"Restaurantes", title:"Local para bar en San Pedro", city:"Monterrey", area:"San Pedro", price:95000, size:100, coords:{lat:25.6516,lng:-100.3606}, description:"Local amplio en San Pedro; excelente para bar o restaurante con licencia.", verified:false, footTraffic:"Alto", status:"published" },
  { id:"cdmx-polanco-5", category:"Restaurantes", title:"Esquina para restaurante en Polanco", city:"CDMX", area:"Polanco", price:145000, size:120, coords:{lat:19.4339,lng:-99.1954}, description:"Restaurante en esquina en Polanco, gran visibilidad y ticket alto.", isExample:true, featured:true, footTraffic:"Alto", status:"published" },
  { id:"mty-centrito-8", category:"Restaurantes", title:"Local con terraza en Centrito Valle", city:"Monterrey", area:"San Pedro (Centrito)", price:120000, size:140, coords:{lat:25.6519,lng:-100.3601}, description:"Local con terraza en Centrito; perfecto para bar-restaurante.", verified:true, footTraffic:"Medio", status:"published" },
  { id:"cdmx-virt-9", category:"Oficina Virtual / Cowork", title:"Oficina virtual en Reforma (domicilio fiscal)", city:"CDMX", area:"Juárez / Reforma", price:2500, size:0, coords:{lat:19.4327,lng:-99.1572}, description:"Domicilio fiscal, manejo de correspondencia y acceso a salas por horas.", verified:true, status:"published" },
  { id:"gdl-cwk-10", category:"Oficina Virtual / Cowork", title:"Cowork flexible en Andares (plan mensual)", city:"Guadalajara", area:"Andares", price:3800, size:0, coords:{lat:20.7094,lng:-103.4122}, description:"Acceso hot-desk, salas de juntas 4 h/mes y café ilimitado.", isExample:true, status:"published" },
  { id:"cdmx-ofi-11", category:"Oficinas físicas", title:"Oficina 180 m² en Polanco (AAA)", city:"CDMX", area:"Polanco", price:98000, size:180, coords:{lat:19.4339,lng:-99.1954}, description:"Planta acondicionada, 2 salas, 1 boardroom, 12 estacionamientos compartidos.", verified:true, featured:true, status:"published" },
  { id:"mty-ofi-12", category:"Oficinas físicas", title:"Piso corporativo 320 m² en Valle", city:"Monterrey", area:"San Pedro", price:210000, size:320, coords:{lat:25.6516,lng:-100.3606}, description:"Planta abierta, site, privados y vista panorámica; edificio con amenidades.", verified:false, status:"published" }
];
const LISTINGS: Listing[] = BASE.map((l, i) => ({
  ...l,
  images: [svgPlaceholder(l.title, colors[i % colors.length])],
  photos: [svgPlaceholder(l.title + " – Foto 1", colors[(i+1)%colors.length]), svgPlaceholder(l.title + " – Foto 2", colors[(i+2)%colors.length])]
}));

/**************** Storage ****************/
const LS = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } },
  set<T>(key: string, value: T) { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }
}

/**************** Core Logic ****************/
function computeResults(list: Listing[], { q, city, priceMin, priceMax, sizeMin, sizeMax, verifiedOnly, sort }: any) {
  let data = [...list].filter(l => l.status !== "draft");
  if (q) data = data.filter(i => (i.title + " " + i.area + " " + i.city).toLowerCase().includes(q.toLowerCase()));
  if (city) data = data.filter(i => i.city === city);
  if (priceMin != null) data = data.filter(i => i.price >= priceMin);
  if (priceMax != null) data = data.filter(i => i.price <= priceMax);
  if (sizeMin != null) data = data.filter(i => i.size >= sizeMin);
  if (sizeMax != null) data = data.filter(i => i.size <= sizeMax);
  if (verifiedOnly) data = data.filter(i => i.verified);
  // Rank base: Featured → Verified → Price asc
  data.sort((a, b) => {
    const f = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (f !== 0) return f;
    const v = Number(Boolean(b.verified)) - Number(Boolean(a.verified));
    if (v !== 0) return v;
    return a.price - b.price;
  });
  if (sort === "price_desc") data.sort((a, b) => b.price - a.price);
  if (sort === "price_asc") data.sort((a, b) => a.price - b.price);
  if (sort === "size_desc") data.sort((a, b) => b.size - a.size);
  if (sort === "newest") data.sort((a, b) => a.id < b.id ? 1 : -1);
  return data;
}

/**************** UI Helpers ****************/
function Badge({ children, color = "bg-slate-100 text-slate-700 border-slate-200" }: { children: React.ReactNode; color?: string }) {
  return <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full border ${color}`}>{children}</span>;
}
function VerifiedBadge() { return <Badge color="bg-emerald-50 text-emerald-700 border-emerald-200">🛡️ Verificado por Local Jiro次郎</Badge>; }
function ExampleBadge() { return <Badge color="bg-amber-50 text-amber-700 border-amber-200">👀 Ejemplo / Placeholder</Badge>; }
function FeaturedTag() { return <span className="absolute top-2 left-2 text-xs bg-amber-500 text-white px-2 py-1 rounded-full shadow">Destacado</span>; }
function AdSlot({ title, cta }: { title: string; cta?: string }) {
  return (
    <div className="rounded-xl border border-dashed p-4 bg-white">
      <div className="text-sm opacity-70">Patrocinado</div>
      <div className="font-semibold">{title}</div>
      <button className="mt-2 text-sm border rounded-full px-3 py-1">{cta || "Anúnciate aquí"}</button>
    </div>
  );
}

/**************** Auth + Profile ****************/
function useAuth() {
  const [user, setUser] = useState<User | null>(LS.get<User | null>("lg_user", null));
  function login(name: string, email: string, role: User["role"]) {
    const u: User = { id: Math.random().toString(36).slice(2), name, email, role, emailVerified: false, kycVerified: role === "landlord" ? false : undefined };
    setUser(u); LS.set("lg_user", u);
  }
  function verifyEmail(code: string) { if (!user) return false; const ok = code === "123456"; if (ok) { const u = { ...user, emailVerified: true }; setUser(u); LS.set("lg_user", u); } return ok; }
  function completeKYC(hasId: boolean, hasLicense: boolean) { if (!user) return false; const ok = !!(hasId && hasLicense); const u = { ...user, kycVerified: ok }; setUser(u); LS.set("lg_user", u); return ok; }
  function updatePassword(code: string, newPass: string) { return code === "123456" && newPass.length >= 6; }
  function logout() { setUser(null); LS.set("lg_user", null); }
  return { user, login, logout, verifyEmail, completeKYC, updatePassword };
}

/**************** Favorites ****************/
function useFavorites(user: User | null) {
  const key = user ? `lg_fav_${user.id}` : `lg_fav_guest`;
  const [fav, setFav] = useState<string[]>(LS.get<string[]>(key, []));
  useEffect(()=>{ LS.set(key, fav) }, [fav]);
  function toggle(id: string) { setFav(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]); }
  return { fav, toggle };
}

/**************** Lead + Messaging Stores ****************/
const leadsStore: Record<string, number> = {};
const contactsByUser: Record<string, string[]> = {};
interface Message { id: string; listingId: string; text: string; createdAt: string }
const messagesByUser: Record<string, Message[]> = {};
interface Notification {
  id: string;
  text: string;
  createdAt: string;
  read?: boolean;
  link?: { page: "community"; postId?: string }; // NEW: where to go when clicked
}
const notificationsByUser: Record<string, Notification[]> = {};
function logContactForUser(userId: string, listingId: string) {
  const uniq = new Set(contactsByUser[userId] || []); uniq.add(listingId); contactsByUser[userId] = Array.from(uniq);
  const msg: Message = { id: Math.random().toString(36).slice(2), listingId, text: `Contacto enviado sobre ${listingId}`, createdAt: new Date().toISOString() };
  messagesByUser[userId] = [msg, ...(messagesByUser[userId] || [])];
  const noti: Notification = { id: Math.random().toString(36).slice(2), text: `Tu contacto sobre ${listingId} fue enviado`, createdAt: new Date().toISOString(), read: false };
  notificationsByUser[userId] = [noti, ...(notificationsByUser[userId] || [])];
}

/**************** Community (posts & replies) ****************/
interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  role: User["role"];           // seeker or landlord
  title: string;                // short summary
  body: string;                 // details
  city?: string;
  createdAt: string;
}
interface CommunityReply {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  role: User["role"];
  body: string;
  createdAt: string;
}

const communityPosts: CommunityPost[] = [];                  // newest first
const repliesByPost: Record<string, CommunityReply[]> = {};  // postId -> replies

/**************** Buttons ****************/
function LeadButton({ listingId, onSent }: { listingId: string; onSent?: ()=>void }) {
  const [sent, setSent] = useState(false);
  const [count, setCount] = useState(leadsStore[listingId] || 0);
  return (
    <button
      onClick={() => { setSent(true); const n=(leadsStore[listingId]||0)+1; leadsStore[listingId]=n; setCount(n); onSent && onSent(); }}
      className={`rounded-full px-4 py-2 text-sm font-semibold border ${sent ? "bg-emerald-50 border-emerald-300" : ""}`}
    >
      {sent ? `Contacto enviado (${count})` : "Solicitar contacto"}
    </button>
  );
}
function ShareRow({ item }: { item: Listing }) {
  const text = encodeURIComponent(`${item.title} – ${item.area}, ${item.city} – $${item.price.toLocaleString()} MXN`);
  const url = encodeURIComponent("https://localgiro.example/listing/" + item.id);
  const whatsapp = `https://wa.me/?text=${text}%20${url}`;
  const mail = `mailto:?subject=${encodeURIComponent("Interés en local: "+item.title)}&body=${text}%0A${url}`;
  return (
    <div className="flex gap-2">
      <a href={whatsapp} target="_blank" rel="noreferrer" className="text-sm border rounded-full px-3 py-2">Compartir WhatsApp</a>
      <a href={mail} className="text-sm border rounded-full px-3 py-2">Compartir Email</a>
    </div>
  );
}

/**************** Card ****************/
function Card({ item, onDetail, favToggle, favActive }: { item: Listing; onDetail: (id: string) => void; favToggle: (id:string)=>void; favActive: boolean }) {
  return (
    <div className="relative rounded-xl border bg-white shadow-sm overflow-hidden">
      {item.featured && <FeaturedTag />}
      <img src={item.images[0]} className="h-40 w-full object-cover"/>
      <div className="p-3 space-y-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold flex items-center gap-2">{item.title}</h3>
          {/* Heart + label only, no frame */}
          <button onClick={()=>favToggle(item.id)} className="flex items-center gap-1 text-sm">
            {favActive ? "❤️ Guardado" : "🤍 Guardar"}
          </button>
        </div>
        <p className="text-sm opacity-70">{item.area} · {item.city}</p>
        <p className="text-sm">${item.price.toLocaleString()} MXN · {item.size} m²</p>
        <div className="flex gap-2 flex-wrap mt-1">
          {item.verified && <VerifiedBadge />}
          {item.isExample && <ExampleBadge />}
          {item.footTraffic && <Badge>🚶 Flujo: {item.footTraffic}</Badge>}
        </div>
        <div className="flex gap-2 flex-wrap">
          {/* Bigger primary action */}
          <button onClick={() => onDetail(item.id)} className="mt-2 border rounded-full px-4 py-2 text-sm md:text-base font-semibold">Ver detalles</button>
        </div>
      </div>
    </div>
  );
}

/**************** Payments ****************/
function CheckoutModal({ onClose, plan }: { onClose: ()=>void; plan: {name:string; price:number; desc:string} }){
  const [processing, setProcessing] = useState(false);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-white max-w-md w-full p-6 rounded-xl" onClick={e=>e.stopPropagation()}>
        <h3 className="text-xl font-bold">Pagar: {plan.name}</h3>
        <p className="text-sm mt-1">{plan.desc}</p>
        <p className="mt-2 text-lg font-semibold">${plan.price.toLocaleString()} MXN</p>
        <div className="mt-4 flex gap-2">
          <button className="border rounded px-3 py-2 text-sm" onClick={()=>setProcessing(true)}>Pagar con Stripe</button>
          <button className="border rounded px-3 py-2 text-sm" onClick={()=>setProcessing(true)}>Pagar con MercadoPago</button>
        </div>
        {processing && <div className="mt-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 p-2 rounded">Simulación de pago exitosa. ¡Gracias!</div>}
        <button className="mt-4 border rounded px-3 py-2 text-sm" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  );
}

/**************** Details ****************/
function DetailModal({ listing, onClose, user, onContact }: { listing: Listing; onClose: () => void; user?: User|null; onContact: ()=>void }) {
  const [activePhoto, setActivePhoto] = useState(0);
  const canContact = !!user && user.emailVerified && (user.role !== "landlord" || user.kycVerified);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-white max-w-3xl w-full p-6 rounded-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
              {listing.title}
              {listing.featured && <Badge>⭐ Destacado</Badge>}
            </h2>
            <div className="flex gap-2 flex-wrap mb-2">
              {listing.verified && <VerifiedBadge />}
              {listing.isExample && <ExampleBadge />}
            </div>
          </div>
          <button onClick={onClose} className="border rounded-full px-3 py-1 text-sm">Cerrar</button>
        </div>
        <div className="mb-3">
          <img src={(listing.photos && listing.photos[activePhoto]) || listing.images[0]} className="w-full h-72 object-cover rounded"/>
          {listing.photos && (
            <div className="flex gap-2 mt-2 overflow-x-auto">
              {listing.photos.map((p, i) => (
                <button key={i} onClick={() => setActivePhoto(i)} className={`h-16 w-24 rounded overflow-hidden border ${activePhoto === i ? "ring-2 ring-blue-500" : ""}`}>
                  <img src={p} className="w-full h-full object-cover"/>
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="mb-2">{listing.description}</p>
        <p className="text-sm opacity-70">{listing.area}, {listing.city}</p>
        <p className="text-sm mb-4">${listing.price.toLocaleString()} MXN · {listing.size} m²</p>

        <div className="border rounded-lg p-3 mb-4 bg-slate-50">
          <h4 className="font-semibold mb-2">Contacto y compartir</h4>
          <div className="flex flex-wrap gap-2 items-center">
            {canContact ? (
              <LeadButton listingId={listing.id} onSent={onContact} />
            ) : (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">Inicia sesión y verifica tu cuenta para contactar.</div>
            )}
            <ShareRow item={listing} />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold">Servicios incluidos</h4>
              <ul className="list-disc list-inside">
                {(listing.utilities && listing.utilities.length ? listing.utilities : ["Agua", "Luz", "Licencia uso de suelo", "Extractor de cocina"]).map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold">Entorno</h4>
              <ul className="list-disc list-inside">
                <li>Flujo peatonal: {listing.footTraffic || "—"}</li>
                <li>Transporte: {(listing.transport && listing.transport.join(", ")) || "—"}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold">Condiciones</h4>
              <ul className="list-disc list-inside">
                <li>Depósito 2 meses</li>
                <li>Contrato mínimo 1 año</li>
                <li>Disponibilidad inmediata</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold">Mapa</h4>
              <iframe title="map-detail" width="100%" height="140" style={{ border: 0 }} src={`https://maps.google.com/maps?q=${listing.coords.lat},${listing.coords.lng}&z=14&output=embed`}/>
            </div>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold">Para anunciantes</h4>
            <button className="w-full border rounded px-3 py-2 text-sm">Destacar anuncio (pago)</button>
            <button className="w-full border rounded px-3 py-2 text-sm">Subir a suscripción</button>
            <button className="w-full border rounded px-3 py-2 text-sm">Contenido patrocinado</button>
            <div className="text-xs text-gray-500">* En fase temprana cobramos por lead calificado.</div>
          </div>
        </div>
        <ReviewsSection listingId={listing.id} />
      </div>
    </div>
  );
}

/**************** Reviews ****************/
interface Review { id: string; rating: number; text: string; createdAt: string }
const reviewsStore: Record<string, Review[]> = {};
function ReviewsSection({ listingId }: { listingId: string }) {
  const [list, setList] = useState<Review[]>(reviewsStore[listingId] || []);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  function addReview() {
    if (!text.trim()) return;
    const r: Review = { id: Math.random().toString(36).slice(2), rating, text: text.trim(), createdAt: new Date().toISOString() };
    const next = [r, ...list]; reviewsStore[listingId] = next; setList(next); setText(""); setRating(5);
  }
  const avg = list.length ? (list.reduce((a, b) => a + b.rating, 0) / list.length) : 0;
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between"><h4 className="font-semibold">Opiniones de la comunidad</h4><div className="text-sm">Promedio: {avg.toFixed(1)} ⭐ ({list.length})</div></div>
      <div className="mt-3 grid sm:grid-cols-2 gap-3">
        <div className="border rounded p-3">
          <div className="text-sm mb-2">Deja tu reseña</div>
          <div className="flex items-center gap-2 mb-2"><label className="text-sm">Calificación:</label><select value={rating} onChange={e=>setRating(Number(e.target.value))} className="border rounded px-2 py-1 text-sm">{[5,4,3,2,1].map(n=> <option key={n} value={n}>{n} ⭐</option>)}</select></div>
          <textarea value={text} onChange={e=>setText(e.target.value)} className="w-full border rounded p-2 text-sm" rows={3} placeholder="Comparte tu experiencia"/>
          <button onClick={addReview} className="mt-2 border rounded px-3 py-1 text-sm">Publicar reseña</button>
          <div className="text-xs text-gray-500 mt-2">Al publicar aceptas nuestras reglas de moderación.</div>
        </div>
        <div className="space-y-2 max-h-56 overflow-auto">
          {list.length===0 && <div className="text-sm text-gray-500">Aún no hay reseñas. Sé el primero.</div>}
          {list.map(r => (
            <div className="border rounded p-3 text-sm" key={r.id}>
              <div className="flex items-center justify-between">
                <div>{"⭐".repeat(r.rating)}<span className="opacity-60">{"⭐".repeat(5-r.rating)}</span></div>
                <div className="text-xs opacity-60">{new Date(r.createdAt).toLocaleDateString()}</div>
              </div>
              <p className="mt-1">{r.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**************** Publish & Dashboards ****************/
function PublishForm({ onAdd, user }: { onAdd: (l: Listing)=>void; user: User }){
  const [form, setForm] = useState<Partial<Listing>>({ category:"Pequeños", city:"CDMX", size:40, price:20000 });
  function update<K extends keyof Listing>(k:K, v: any){ setForm(prev=>({...prev, [k]: v})) }
  function submit(status: "draft"|"published"){ if(!form.title||!form.area||!form.city){ return; } const id = `new-${Math.random().toString(36).slice(2)}`; const base: Listing = {
      id, category: form.category as string, title: form.title as string, city: form.city as string, area: form.area as string, price: Number(form.price||0), size: Number(form.size||0),
      coords: {lat:19.4326, lng:-99.1332}, description: form.description || "", images:[svgPlaceholder(form.title||"Nuevo", colors[0])], photos:[svgPlaceholder("Foto 1", colors[1])],
      verified:false, isExample:false, featured:false, footTraffic:"Medio", utilities:["Agua","Luz"], status, ownerId: user.id
    }; onAdd(base); }
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold text-lg mb-3">Publicar nuevo anuncio</h3>
      <div className="grid md:grid-cols-2 gap-3 text-sm">
        <input className="border rounded px-3 py-2" placeholder="Título" onChange={e=>update("title", e.target.value)} />
        <input className="border rounded px-3 py-2" placeholder="Zona/Barrio" onChange={e=>update("area", e.target.value)} />
        <select className="border rounded px-3 py-2" defaultValue="CDMX" onChange={e=>update("city", e.target.value)}>
          <option>CDMX</option><option>Guadalajara</option><option>Monterrey</option>
        </select>
        <select className="border rounded px-3 py-2" defaultValue="Pequeños" onChange={e=>update("category", e.target.value)}>
          <option>Pequeños</option><option>Restaurantes</option><option>Oficina Virtual / Cowork</option><option>Oficinas físicas</option>
        </select>
        <input type="number" className="border rounded px-3 py-2" placeholder="Precio MXN" onChange={e=>update("price", Number(e.target.value))} />
        <input type="number" className="border rounded px-3 py-2" placeholder="Tamaño m²" onChange={e=>update("size", Number(e.target.value))} />
        <textarea className="md:col-span-2 border rounded px-3 py-2" rows={3} placeholder="Descripción" onChange={e=>update("description", e.target.value)} />
      </div>
      <div className="flex gap-2 mt-3">
        <button className="border rounded px-3 py-2 text-sm" onClick={()=>submit("draft")}>Guardar borrador</button>
        <button className="border rounded px-3 py-2 text-sm" onClick={()=>submit("published")}>Publicar</button>
      </div>
      <div className="text-xs text-gray-500 mt-2">* La verificación la realiza nuestro equipo antes de mostrar el sello.</div>
    </div>
  );
}
function LandlordDashboard({ all, onUpdate, user }: { all: Listing[]; onUpdate: (list: Listing[])=>void; user: User }){
  const mine = all.filter(l => l.ownerId === user.id);
  function toggleFeatured(id: string){ onUpdate(all.map(l => l.id===id? {...l, featured: !l.featured}: l)); }
  function toggleStatus(id: string){ onUpdate(all.map(l => l.id===id? {...l, status: l.status==="draft"?"published":"draft"}: l)); }
  function addNew(l: Listing){ onUpdate([l, ...all]) }
  return (
    <div className="space-y-4">
      <PublishForm onAdd={addNew} user={user} />
      <div className="border rounded-xl p-4 bg-white">
        <h3 className="font-semibold text-lg mb-3">Mis anuncios ({mine.length})</h3>
        <div className="space-y-2">
          {mine.map(m => (
            <div key={m.id} className="grid md:grid-cols-6 items-center gap-2 border rounded p-2">
              <div className="md:col-span-2 text-sm">{m.title}<div className="text-xs opacity-70">{m.city} · {m.area}</div></div>
              <div className="text-sm">${m.price.toLocaleString()}</div>
              <div className="text-sm">{m.status}</div>
              <div className="text-sm">Leads: {leadsStore[m.id] || 0}</div>
              <div className="flex gap-2 justify-end">
                <button className="border rounded px-2 py-1 text-xs" onClick={()=>toggleStatus(m.id)}>{m.status==="draft"?"Publicar":"Mover a borrador"}</button>
                <button className="border rounded px-2 py-1 text-xs" onClick={()=>toggleFeatured(m.id)}>{m.featured?"Quitar Destacado":"Destacar (pago)"}</button>
              </div>
            </div>
          ))}
          {mine.length===0 && <div className="text-sm text-gray-500">Aún no tienes anuncios.</div>}
        </div>
      </div>
    </div>
  );
}
function SeekerDashboard({ fav, all }: { fav: string[]; all: Listing[] }){
  const saved = all.filter(l => fav.includes(l.id));
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold text-lg mb-3">Mis favoritos ({saved.length})</h3>
      <div className="grid md:grid-cols-3 gap-3">
        {saved.map(l => (<div key={l.id} className="border rounded p-3 text-sm"><div className="font-semibold">{l.title}</div><div className="opacity-70">{l.city} · {l.area}</div><div>${l.price.toLocaleString()} MXN</div></div>))}
        {saved.length===0 && <div className="text-sm text-gray-500">Aún no guardas locales.</div>}
      </div>
    </div>
  );
}
function PaymentsPage(){
  const [modal, setModal] = useState<null | {name:string; price:number; desc:string}>(null);
  const plans = [
    { name: "Destacado 7 días", price: 599, desc: "Tu anuncio aparece primero dentro de la categoría." },
    { name: "Suscripción Pro (mensual)", price: 1499, desc: "Publica ilimitado + analíticas + sello Pro." },
    { name: "Pago por lead (beta)", price: 99, desc: "Solo pagas cuando recibes un contacto calificado." }
  ];
  return (
    <div className="max-w-4xl mx_auto p-4">
      <h2 className="text-2xl font-bold mb-2">Planes y Pagos</h2>
      <p className="text-sm text-gray-600 mb-4">Activa monetización por Destacados, Suscripción o por Lead.</p>
      <div className="grid md:grid-cols-3 gap-4">
        {plans.map(p => (
          <div key={p.name} className="border rounded-xl p-4 bg-white">
            <div className="font-semibold">{p.name}</div>
            <div className="text-sm opacity-80 mt-1">{p.desc}</div>
            <div className="text-xl font-bold mt-2">${p.price.toLocaleString()} MXN</div>
            <button className="mt-3 border rounded px-3 py-2 text-sm" onClick={()=>setModal(p)}>Elegir</button>
          </div>
        ))}
      </div>
      {modal && <CheckoutModal plan={modal} onClose={()=>setModal(null)} />}
    </div>
  );
}

/**************** Static Pages ****************/
function AboutPage(){
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <h2 className="text-2xl font-bold">Sobre LocalGiro</h2>
      <p className="text-gray-700">Conectamos emprendedores con locales verificados para gastronomía y oficinas. Nuestro enfoque en verificación y reseñas reduce fraudes y acelera decisiones.</p>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="border rounded p-4"><h4 className="font-semibold mb-1">Transparencia</h4><p className="text-sm">Marcamos ejemplos y verificamos anuncios reales.</p></div>
        <div className="border rounded p-4"><h4 className="font-semibold mb-1">Seguridad</h4><p className="text-sm">Verificación de identidad y licencia de negocio para anunciantes.</p></div>
        <div className="border rounded p-4"><h4 className="font-semibold mb-1">Crecimiento</h4><p className="text-sm">Opciones de monetización graduales (destacados, suscripción, por lead).</p></div>
      </div>
    </div>
  );
}

/**************** Auth Screens ****************/
function AuthPanel({ onLogin }: { onLogin: (name:string,email:string,role:User["role"])=>void }){
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<User["role"]>("seeker");
  const [step, setStep] = useState<"form"|"code"|"done">("form");
  const [code, setCode] = useState("");
  return (
    <div className="max-w-md mx-auto p-4 border rounded-xl bg-white">
      <h2 className="text-xl font-bold mb-2">Ingresar / Registrarse</h2>
      {step==="form" && (
        <div className="grid gap-2 text-sm">
          <input className="border rounded px-3 py-2" placeholder="Nombre" value={name} onChange={e=>setName(e.target.value)} />
          <input className="border rounded px-3 py-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          <select className="border rounded px-3 py-2" value={role} onChange={e=>setRole(e.target.value as any)}>
            <option value="seeker">Buscador (quiero rentar)</option>
            <option value="landlord">Anunciante (propietario/agente)</option>
          </select>
          <button className="border rounded px-3 py-2" onClick={()=>setStep("code")}>Enviar código</button>
          <div className="text-xs text-gray-500">Te enviaremos un código de verificación (usa <b>123456</b> en demo).</div>
        </div>
      )}
      {step==="code" && (
        <div className="grid gap-2 text-sm">
          <input className="border rounded px-3 py-2" placeholder="Código de 6 dígitos" value={code} onChange={e=>setCode(e.target.value)} />
          <button className="border rounded px-3 py-2" onClick={()=>{ if(code==="123456"){ onLogin(name||"Usuario", email||"demo@localgiro", role); setStep("done"); } }}>Verificar y continuar</button>
          <div className="text-xs text-gray-500">No recibiste el código? Reenviar</div>
        </div>
      )}
      {step==="done" && <div className="text-sm text-emerald-700">¡Verificado! Ya puedes continuar.</div>}
      <div className="text-xs text-gray-500 mt-3">* Simulación de autenticación + verificación por código.</div>
    </div>
  );
}
function PasswordUpdatePanel({ onVerify }: { onVerify:(ok:boolean)=>void }){
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold text-lg mb-2">Actualizar contraseña</h3>
      <div className="grid gap-2 text-sm">
        <input className="border rounded px-3 py-2" placeholder="Código de verificación (123456)" value={code} onChange={e=>setCode(e.target.value)} />
        <input type="password" className="border rounded px-3 py-2" placeholder="Nueva contraseña (≥6)" value={pass} onChange={e=>setPass(e.target.value)} />
        <button className="border rounded px-3 py-2" onClick={()=>onVerify(code==="123456" && pass.length>=6)}>Actualizar</button>
      </div>
    </div>
  );
}
function KYCPanel({ onComplete }: { onComplete:(ok:boolean)=>void }){
  const [idUploaded, setIdUploaded] = useState(false);
  const [licUploaded, setLicUploaded] = useState(false);
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold text-lg mb-2">Verificación de anunciante</h3>
      <p className="text-sm text-gray-600 mb-2">Para publicar en México requerimos <b>INE/Pasaporte</b> y <b>licencia de negocio</b>.</p>
      <div className="grid md:grid-cols-2 gap-3 text-sm">
        <button className={`border rounded px-3 py-2 ${idUploaded?"bg-emerald-50 border-emerald-300":""}`} onClick={()=>setIdUploaded(true)}>Subir identificación (mock)</button>
        <button className={`border rounded px-3 py-2 ${licUploaded?"bg-emerald-50 border-emerald-300":""}`} onClick={()=>setLicUploaded(true)}>Subir licencia (mock)</button>
      </div>
      <button className="mt-3 border rounded px-3 py-2 text-sm" onClick={()=>onComplete(idUploaded && licUploaded)}>Enviar para verificación</button>
      <div className="text-xs text-gray-500 mt-2">Revisión en 24–48 h (simulada).</div>
    </div>
  );
}
function EmailCodePanel({ onVerify }: { onVerify: (code:string)=>void }){
  const [code, setCode] = useState("");
  return (
    <div className="flex gap-2 items-center">
      <input className="border rounded px-3 py-2 text-sm" placeholder="Código (123456)" value={code} onChange={e=>setCode(e.target.value)} />
      <button className="border rounded px-3 py-2 text-sm" onClick={()=>onVerify(code)}>Verificar</button>
    </div>
  );
}

/**************** Account Panels ****************/
function MessagesPanel({ userId }: { userId: string }){
  const list = messagesByUser[userId] || [];
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold mb-2">Bandeja de mensajes</h3>
      {list.length===0 ? <div className="text-sm text-gray-500">Aún no hay mensajes.</div> : (
        <div className="space-y-2">
          {list.map(m => (
            <div key={m.id} className="border rounded p-2 text-sm"><div className="opacity-60 text-xs">{new Date(m.createdAt).toLocaleString()}</div>{m.text}</div>
          ))}
        </div>
      )}
    </div>
  );
}
function NotificationsPanel({ userId, onMarkAll }: { userId: string; onMarkAll: ()=>void }){
  const list = notificationsByUser[userId] || [];
  const unread = list.filter(n=>!n.read).length;
  return (
    <div className="border rounded-xl p-4 bg-white">
      <div className="flex items-center justify_between"><h3 className="font-semibold">Notificaciones {unread>0 && <span className="ml-2 text-xs bg-emerald-500 text-white px-2 py-0.5 rounded-full">{unread}</span>}</h3><button className="text-xs underline" onClick={onMarkAll}>Marcar todas como leídas</button></div>
      {list.length===0 ? <div className="text-sm text-gray-500 mt-2">Sin notificaciones.</div> : (
        <ul className="list-disc list-inside text-sm text-gray-700 mt-2">
          {list.map(n => (<li key={n.id} className={n.read?"opacity-60":""}>{n.text} <span className="text-xs opacity-60">({new Date(n.createdAt).toLocaleString()})</span></li>))}
        </ul>
      )}
    </div>
  );
}
function ContactedListings({ userId, all }: { userId: string; all: Listing[] }){
  const ids = contactsByUser[userId] || [];
  const list = all.filter(l => ids.includes(l.id));
  return (
    <div className="border rounded-xl p-4 bg-white">
      <h3 className="font-semibold mb-2">Locales que contactaste</h3>
      <div className="grid md:grid-cols-2 gap-3">
        {list.map(l => (
          <div key={l.id} className="border rounded p-3 text-sm">
            <div className="font-semibold">{l.title}</div>
            <div className="opacity-70">{l.city} · {l.area}</div>
          </div>
        ))}
        {list.length===0 && <div className="text-sm text-gray-500">Aún no contactaste anuncios.</div>}
      </div>
    </div>
  );
}

/**************** Main App ****************/
export default function App(){
  const { user, login, logout, verifyEmail, completeKYC } = useAuth();
  const [q,setQ]=useState("");
  const [city,setCity]=useState("");
  const [mode,setMode]=useState<"list"|"map">("list");
  const [detail,setDetail]=useState<Listing|null>(null);
  const [showTransparency,setShowTransparency]=useState(true);
  const [page,setPage]=useState<"home"|"auth"|"account"|"publish"|"payments"|"about">("home");
  const [listings, setListings] = useState<Listing[]>(LISTINGS);
  const [priceMin, setPriceMin] = useState<number|undefined>();
  const [priceMax, setPriceMax] = useState<number|undefined>();
  const [sizeMin, setSizeMin] = useState<number|undefined>();
  const [sizeMax, setSizeMax] = useState<number|undefined>();
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<"featured"|"price_asc"|"price_desc"|"size_desc"|"newest">("featured");
  const [contactBump, setContactBump] = useState(0); // triggers account panels rerender

  const { fav, toggle } = useFavorites(user);
  const results = useMemo(()=>computeResults(listings,{ q, city, priceMin, priceMax, sizeMin, sizeMax, verifiedOnly, sort }),[listings,q,city,priceMin,priceMax,sizeMin,sizeMax,verifiedOnly,sort]);

  // Tests: sanity + contacted-log
  useEffect(()=>{
    try {
      const probe: Listing[] = [
        { id:"a", category:"Pequeños", title:"A", city:"CDMX", area:"X", price:10, size:10, coords:{lat:0,lng:0}, description:"", images:[""], featured:true },
        { id:"b", category:"Pequeños", title:"B", city:"CDMX", area:"X", price:5, size:10, coords:{lat:0,lng:0}, description:"", images:[""], verified:true },
        { id:"c", category:"Pequeños", title:"C", city:"CDMX", area:"X", price:1, size:10, coords:{lat:0,lng:0}, description:"", images:[""] },
      ];
      const r = computeResults(probe, { q:"", city:"", verifiedOnly:false, sort:"featured" });
      console.assert(r[0].id === "a", "Featured should rank first");
      const r2 = computeResults(probe, { q:"", city:"", verifiedOnly:true, sort:"featured" });
      console.assert(r2.every(x=>x.verified), "VerifiedOnly filter should return only verified listings");
      const r3 = computeResults(probe, { q:"", city:"", verifiedOnly:false, sort:"price_asc" });
      console.assert(r3[0].id === "c" && r3[2].id === "a", "Price ascending should put cheapest first");
    } catch(e){ console.warn("Sanity tests failed:", e); }
  }, []);

  function renderCategory(cat:string,label:string){
    return (
  <section className="section" key={cat}>
    <div className="flex items-center justify-between mb-3">
      <h2 className="title">{label}</h2>
      <AdSlot
        title={`Top locales para ${label.toLowerCase()}`}
        cta="Promociona tu marca"
      />
    </div>

    {/* listing grid */}
<div className="grid md:grid-cols-3 gap-4">
  {results
    .filter(l => l.category === cat)
    .map(r => (
      <div
        key={r.id}
        className="card overflow-hidden hover:shadow-lg transition"
      >
        {/* Cover image (or a soft placeholder if missing) */}
        {r.cover ? (
          <img
            src={r.cover}
            alt={r.title}
            className="w-full h-40 object-cover"
          />
        ) : (
          <div className="h-40 w-full bg-gradient-to-r from-slate-50 to-slate-100" />
        )}

        {/* Card body */}
        <div className="p-4">
          <h3 className="font-semibold">{r.title}</h3>
          <p className="muted">
            {r.city} · {r.size} m²
          </p>
          <p className="mt-1 font-medium">
            {r.price} MXN
          </p>

          <div className="mt-3 flex gap-2">
            <button className="btn">Guardar</button>
            <button
              className="btn-outline"
              onClick={() =>
                setDetail(results.find(x => x.id === r.id)!)
              }
            >
              Ver detalles
            </button>
          </div>
        </div>
      </div>
    ))}
</div>
  </section>
);
  }

  // Page bodies
  let body: React.ReactNode = null;
  if(page === "auth") body = <div className="max-w-5xl mx-auto p-4"><AuthPanel onLogin={(...args)=>{login(...args); setPage("account");}}/></div>;

  if(page === "account") body = (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <h2 className="text-2xl font-bold">Mi cuenta</h2>
      {!user && <div className="text-sm">Necesitas iniciar sesión.</div>}
      {user && (
        <>
          <div className="border rounded-xl p-4 bg-white flex items-center justify-between">
            <div>
              <div className="font-semibold">{user.name}</div>
              <div className="text-sm opacity-70">{user.email} · Rol: {user.role}</div>
              <div className="text-xs mt-1">Email: {user.emailVerified? "✅ Verificado":"❌ Pendiente"} {user.role==="landlord" && `· KYC: ${user.kycVerified?"✅ Verificado":"❌ Pendiente"}`}</div>
            </div>
            <button className="border rounded px-3 py-2 text-sm" onClick={logout}>Cerrar sesión</button>
          </div>

          {!user.emailVerified && (
            <div className="border rounded-xl p-4 bg-white">
              <h3 className="font-semibold mb-2">Verificar email</h3>
              <EmailCodePanel onVerify={(code)=>{ verifyEmail(code); }} />
            </div>
          )}

          {user.role === "landlord" && !user.kycVerified && (
            <KYCPanel onComplete={(ok)=>{ if(ok) completeKYC(true,true); }} />
          )}

          <PasswordUpdatePanel onVerify={(ok)=>{ /* noop demo */ }} />

          {user.role === "landlord" ? (
            user.kycVerified ? (
              <LandlordDashboard all={listings} onUpdate={setListings} user={user} />
            ) : (
              <div className="border rounded-xl p-4 bg-amber-50 border-amber-200 text-amber-800">Completa la verificación para habilitar la publicación.</div>
            )
          ) : (
            <SeekerDashboard fav={fav} all={listings} />
          )}

          {/* New account panels */}
          <MessagesPanel userId={user.id} key={`msg-${contactBump}`} />
          <NotificationsPanel userId={user.id} onMarkAll={()=>{ (notificationsByUser[user.id]||[]).forEach(n=>n.read=true); setContactBump(x=>x+1); }} />
          <ContactedListings userId={user.id} all={listings} />
        </>
      )}
    </div>
  );

  if(page === "publish") body = (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <h2 className="text-2xl font-bold">Publicar</h2>
      {!user && (
        <div className="border rounded-xl p-4 bg-white">
          <h3 className="font-semibold">¿Quieres publicar tus oficinas o locales?</h3>
          <p className="text-sm text-gray-600">Regístrate, verifica tu email y tu identidad para empezar.</p>
          <button className="mt-2 border rounded px-3 py-2 text-sm" onClick={()=>setPage("auth")}>Regístrate ahora y publica</button>
        </div>
      )}
      {user && user.role!=="landlord" && <div className="border rounded-xl p-4 bg-amber-50 border-amber-200 text-amber-800">Cambia a cuenta de anunciante para publicar.</div>}
      {user && user.role==="landlord" && !user.kycVerified && (
        <div className="border rounded-xl p-4 bg-white">
          <h3 className="font-semibold">Verificación requerida</h3>
          <p className="text-sm text-gray-600">Sube tu identificación y licencia de negocio para publicar.</p>
          <KYCPanel onComplete={(ok)=>{ if(ok) completeKYC(true,true); }} />
        </div>
      )}
      {user && user.role==="landlord" && user.kycVerified && <LandlordDashboard all={listings} onUpdate={setListings} user={user} />}
    </div>
  );

  if(page === "payments") body = <PaymentsPage/>;
  if(page === "about") body = <AboutPage/>;

  if(page === "home") body = (
    <>
      <header className="section text-center">
        <h1 className="text-3xl font-bold mb-2">Encuentra tu local ideal</h1>
        <p className="opacity-90">Locales para restaurantes, cafés, oficinas y más en las mejores zonas</p>
        {showTransparency && (
          <div className="max-w-3xl mx-auto mt-4 text-left bg-white/10 backdrop-blur rounded-xl p-3">
            <div className="text-sm"><span className="font-semibold">Transparencia:</span> Algunas publicaciones son ejemplos para mostrar categorías mientras cerramos alianzas. Cada anuncio real está marcado como <span className="font-semibold">Verificado por Local Jiro次郎</span>.</div>
            <button className="mt-2 text-xs underline" onClick={()=>setShowTransparency(false)}>Ocultar</button>
          </div>
        )}
      </header>

     {/* --- Search / Filters --- */}
<div className="panel mb-6">
  {/* Top inputs */}
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {/* Search text */}
    <input
      className="input"
      placeholder="Buscar (título, zona, ciudad)"
      value={q}
      onChange={(e) => setQ(e.target.value)}
    />

    {/* City */}
    <select
      className="select"
      value={city}
      onChange={(e) => setCity(e.target.value)}
    >
      <option value="">Todas ciudades</option>
      <option value="CDMX">CDMX</option>
      <option value="Guadalajara">Guadalajara</option>
      <option value="Monterrey">Monterrey</option>
    </select>

    {/* $ min */}
    <input
      className="input"
      placeholder="$ mín"
      value={priceMin ?? ""}
      onChange={(e) =>
        setPriceMin(e.target.value ? Number(e.target.value) : undefined)
      }
      type="number"
      min={0}
    />

    {/* $ max */}
    <input
      className="input"
      placeholder="$ máx"
      value={priceMax ?? ""}
      onChange={(e) =>
        setPriceMax(e.target.value ? Number(e.target.value) : undefined)
      }
      type="number"
      min={0}
    />
  </div>

  {/* Bottom toolbar */}
  <div className="mt-3 flex flex-wrap items-center gap-2">
    {/* Sort */}
    <select
      className="select"
      value={sort}
      onChange={(e) => setSort(e.target.value as any)}
    >
      <option value="featured">Orden: Recomendado</option>
      <option value="price_asc">Precio ↑</option>
      <option value="price_desc">Precio ↓</option>
      <option value="size_desc">Tamaño ↓</option>
      <option value="newest">Más reciente</option>
    </select>

    {/* Verified only */}
    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        className="check"
        checked={verifiedOnly}
        onChange={(e) => setVerifiedOnly(e.target.checked)}
      />
      Solo verificados
    </label>

    {/* Right-aligned action buttons */}
    <div className="ml-auto flex flex-wrap gap-2">
      <button
        className={mode === "list" ? "btn" : "btn-outline"}
        onClick={() => setMode("list")}
      >
        Lista
      </button>
      <button
        className={mode === "map" ? "btn" : "btn-outline"}
        onClick={() => setMode("map")}
      >
        Mapa
      </button>

      <button className="btn" onClick={() => setPage("publish")}>
        Publica tu anuncio
      </button>
      <button className="btn-outline" onClick={() => setPage("payments")}>
        Planes y pagos
      </button>
    </div>
  </div>
</div>
      {mode==="list" && (
        <div>
          {renderCategory("Pequeños","Locales pequeños (café, ramen, pequeños restaurantes)")}
          {renderCategory("Restaurantes","Locales para restaurantes (más asientos o m²)")}
          {renderCategory("Oficina Virtual / Cowork","Oficina virtual o cowork para PyMEs")}
          {renderCategory("Oficinas físicas","Oficinas físicas (medianas a grandes empresas)")}
        </div>
      )}

      {mode==="map" && (
        <div className="max-w-6xl mx-auto p-4">
          {results.length>0? (
            <>
              <iframe title="map" width="100%" height="520" style={{border:0}} src={`https://maps.google.com/maps?q=${results[0].coords.lat},${results[0].coords.lng}&z=13&output=embed`}/>
              <div className="mt-3 overflow-x-auto"><div className="flex gap-2 min-w-max">{results.map(r => (
                <button key={r.id} onClick={()=>setDetail(r)} className="rounded-xl border px-3 py-2 flex items-center gap-2 bg-white">
                  <img src={r.images[0]} className="w-14 h-10 object-cover rounded"/>
                  <span className="text-sm whitespace-nowrap">{r.area} · ${r.price.toLocaleString()}</span>
                  {r.verified && <span className="text-xs ml-2">🛡️</span>}
                  {r.isExample && <span className="text-xs ml-1">👀</span>}
                </button>
              ))}</div></div>
            </>
          ) : <div>No results</div>}
        </div>
      )}

      {detail && <DetailModal listing={detail} onClose={()=>setDetail(null)} user={user} onContact={()=>{ if(user){ logContactForUser(user.id, detail.id); setContactBump(x=>x+1); } }} />}

      <section className="bg-white py-12 mt-8"><div className="max-w-5xl mx-auto text-center">
        <h3 className="text-xl font-bold mb-3">¿Por qué LocalGiro?</h3>
        <p className="text-gray-600 mb-6">Locales verificados y asesoría personalizada para emprender con confianza.</p>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-4 border rounded-lg"><h4 className="font-semibold mb-2">Locales verificados</h4><p className="text-sm text-gray-600">Revisión de requisitos básicos.</p></div>
          <div className="p-4 border rounded-lg"><h4 className="font-semibold mb-2">Asesoría experta</h4><p className="text-sm text-gray-600">Desde la búsqueda hasta la firma.</p></div>
          <div className="p-4 border rounded-lg"><h4 className="font-semibold mb-2">Enfoque gastronómico</h4><p className="text-sm text-gray-600">Restaurantes, cafés y dark kitchens.</p></div>
        </div>
      </div></section>
    </>
  );

  return (
  <div className="min-h-screen flex flex-col">
    {/* NAV */}
    <nav className="nav">
      <div className="nav-row">
        <div className="nav-brand">LocalGiro</div>
        <div className="nav-links">
          <button className="nav-link" onClick={() => setPage("home")}>Inicio</button>
          <button className="nav-link" onClick={() => setPage("about")}>Sobre nosotros</button>
          <button className="nav-link" onClick={() => setPage("publish")}>Publicar</button>
          <button className="nav-link" onClick={() => setPage("payments")}>Pagos</button>

          {user ? (
            <button className="nav-link" onClick={() => setPage("account")}>Mi cuenta</button>
          ) : (
            <button className="nav-link" onClick={() => setPage("auth")}>Ingresar</button>
          )}
        </div>
      </div>
    </nav>

    {/* MAIN PAGE CONTENT */}
    <main className="section flex-1 py-8">
      {body}
    </main>

    {/* FOOTER */}
    <footer className="border-t py-6 text-center text-sm text-gray-500">
      &copy; {new Date().getFullYear()} LocalGiro
    </footer>
  </div>
);
}
