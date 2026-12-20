// R334: skriv til DOM bare når verdien faktisk endres. Byggeskjermen og PRØV skrev ~20 ganger per bilde til DOM med samme verdi
// (tekst, disabled, aria-disabled, classList.remove på klasser som ikke var der). Hver slik skriving gir en DOM-endring som nettleseren
// må regne stil (og ofte layout) på nytt for; på iPhone gir det rykk. Ren hjelpekode uten egen tilstand, testes i node (test_hitch.mjs).

// tekst (textContent) bare når den er ny
export function setText(el, s) {
  if (!el) return false; s = s == null ? '' : String(s);
  if (el.textContent === s) return false; el.textContent = s; return true;
}
// attributt bare når verdien er ny (null/undefined fjerner det)
export function setAttr(el, k, v) {
  if (!el || !el.setAttribute) return false;
  if (v == null) { if (el.hasAttribute ? !el.hasAttribute(k) : el.getAttribute?.(k) == null) return false; el.removeAttribute?.(k); return true; }
  v = String(v); if (el.getAttribute?.(k) === v) return false; el.setAttribute(k, v); return true;
}
// disabled bare når den endres
export function setDisabled(el, v) {
  if (!el) return false; v = !!v; if (!!el.disabled === v) return false; el.disabled = v; return true;
}
// klasse av/på (classList.remove/add skriver alltid til attributtet, også når klassen ikke var der; toggle med force gjør det ikke, men vi sjekker likevel)
export function setClass(el, c, on) {
  const cl = el && el.classList; if (!cl) return false; on = !!on;
  if (typeof cl.contains === 'function' && cl.contains(c) === on) return false; if (on) cl.add(c); else cl.remove(c); return true;
}
// stil (inline) bare når verdien er ny; k er et CSS-navn (f.eks. 'width' eller '--lhb')
export function setStyle(el, k, v) {
  const st = el && el.style; if (!st) return false; v = v == null ? '' : String(v);
  const cur = st.getPropertyValue ? st.getPropertyValue(k) : st[k];
  if (cur === v) return false; if (st.setProperty) st.setProperty(k, v); else st[k] = v; return true;
}
