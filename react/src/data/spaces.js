// Ported unchanged from the old app.js: spaces, migration and the invite check. Wrapped so React can call them.
import { getFunctions, httpsCallable } from "firebase/functions";
export function makeSpaces({ F, db, app }) {
  const H = id => F.doc(db, "households", id);
  const U = uid => F.doc(db, "users", uid);
  const getSnap = async ref => { try { return await F.getDoc(ref); } catch { try { return await F.getDocFromCache(ref); } catch { return null; } } };
  const codeFrom = v => { let c = String(v || "").trim(); const m = c.match(/join=([A-Za-z0-9_-]+)/); if (m) c = m[1]; return /^[A-Za-z0-9_-]{3,40}$/.test(c) ? c : ""; };

  async function createPersonal(user, name, extra) {
    const ref = F.doc(F.collection(db, "households"));
    const me = Object.assign({ id: user.uid, name: name || "Me" }, (extra && extra.me) || {});
    await F.setDoc(ref, Object.assign({}, (extra && extra.top) || {}, {
      type: "personal", owner: user.uid, members: [user.uid], created: Date.now(),
      settings: Object.assign({ currency: "MVR", opening: 0 }, (extra && extra.settings) || {}, { people: [me], openingBy: { [user.uid]: +((extra && extra.opening) || 0) } })
    }));
    return ref.id;
  }

  // One-time move from the old shared household to: your private space + a "Household" group.
  async function migrate(user, hid, udata) {
    const hs = await getSnap(H(hid)); if (!hs || !hs.exists()) return null;
    const hh = hs.data();
    const pOf = hh.personOf || {}, mine = pOf[user.uid] || "p1";
    const st = hh.legacy || hh.settings || {}, people = st.people || [];
    const uidOf = pid => Object.keys(pOf).find(u => pOf[u] === pid) || pid;
    const me = people.find(p => p.id === mine) || { name: (user.email || "Me").split("@")[0] };
    const budgets = st.budgets || {};
    const personal = await createPersonal(user, me.name, {
      me: { bank: me.bank || "", acct: me.acct || "", color: me.color || "" },
      opening: ((st.openingBy || {})[mine]) || 0,
      settings: { currency: st.currency || "MVR", budgets: budgets[mine] ? { [user.uid]: budgets[mine] } : {} },
      top: { ai: hh.ai || { server: false }, gemini: hh.gemini || { key: "" } }
    });
    const read = async col => (await F.getDocs(F.collection(H(hid), col))).docs.map(d => Object.assign({ id: d.id }, d.data()));
    const [entries, goals, loans, recurring, settlements] = await Promise.all(["entries", "goals", "loans", "recurring", "settlements"].map(read));
    const isOwnerFirst = (hh.members || [])[0] === user.uid;
    let batch = F.writeBatch(db), n = 0;
    const flush = async () => { if (n) { await batch.commit(); batch = F.writeBatch(db); n = 0; } };
    const op = async fn => { fn(batch); if (++n >= 400) await flush(); };
    const clean = o => { const c = JSON.parse(JSON.stringify(o)); delete c.id; return c; };
    const toPersonal = async (col, x, patch) => {
      await op(b => b.set(F.doc(F.collection(H(personal), col), x.id), clean(Object.assign({}, x, patch, { author: user.uid }))));
      await op(b => b.delete(F.doc(F.collection(H(hid), col), x.id)));
    };
    const stayGroup = async (col, x, patch) => op(b => b.set(F.doc(F.collection(H(hid), col), x.id), clean(Object.assign({}, x, patch, { author: user.uid }))));
    const minePerson = x => (x.person || "p1") === mine;
    const sharedGoals = new Set(goals.filter(g => g.owner === "shared").map(g => g.id));
    for (const e of entries.filter(minePerson)) {
      if ((e.split && e.split.with) || (e.goalId && sharedGoals.has(e.goalId))) await stayGroup("entries", e, e.split ? { person: user.uid, split: Object.assign({}, e.split, { with: uidOf(e.split.with) }) } : { person: user.uid });
      else await toPersonal("entries", e, { person: user.uid });
    }
    for (const l of loans.filter(minePerson)) await toPersonal("loans", l, { person: user.uid });
    for (const r of recurring.filter(minePerson)) await toPersonal("recurring", r, { person: user.uid });
    for (const g of goals) {
      if (g.owner === mine) await toPersonal("goals", g, { owner: user.uid });
      else if (g.owner === "shared" && isOwnerFirst) await stayGroup("goals", g, {});
    }
    if (isOwnerFirst) for (const s of settlements) await stayGroup("settlements", s, { from: uidOf(s.from), to: uidOf(s.to) });
    await flush();
    // turn the old household into a group (first person to update does this)
    if (hh.type !== "group") {
      const names = {}, colors = {};
      people.forEach(p => { const u = uidOf(p.id); if ((hh.members || []).includes(u)) { names[u] = p.name; if (p.color) colors[u] = p.color; } });
      const gb = {}; if (budgets.all) gb.all = budgets.all;
      await F.updateDoc(H(hid), { type: "group", name: "Household", owner: (hh.members || [user.uid])[0], names, colors, legacy: st,
        settings: { currency: st.currency || "MVR", opening: 0, budgets: gb } });
    } else {
      await F.updateDoc(H(hid), { ["names." + user.uid]: me.name });
    }
    await F.setDoc(U(user.uid), { personal, spaces: F.arrayUnion(hid), name: me.name, email: user.email || "" }, { merge: true });
    return personal;
  }

  async function joinGroup(user, code, name) {
    await F.updateDoc(H(code), { members: F.arrayUnion(user.uid), ["names." + user.uid]: name || (user.email || "Member").split("@")[0] });
    await F.setDoc(U(user.uid), { spaces: F.arrayUnion(code) }, { merge: true });
  }

  async function loadSpaces(user, udata) {
    const ps = await getSnap(H(udata.personal));
    const aiOn = d => !!(d && d.ai && d.ai.server);
    const list = [{ id: udata.personal, name: "Me", type: "personal", role: "member", ai: aiOn(ps && ps.exists() && ps.data()) }];
    for (const id of [...new Set(udata.spaces || [])]) {
      const s = await getSnap(H(id));
      if (s && s.exists() && (s.data().members || []).includes(user.uid)) list.push({ id, name: s.data().name || "Group", type: "group", role: "member", owner: s.data().owner, ai: aiOn(s.data()) });
    }
    return list;
  }
  const callAccess = async data => (await httpsCallable(getFunctions(app, "asia-south1"), "access", { timeout: 30000 })(data || {})).data || {};
  const accKey = uid => "pl-acc-" + uid;
  async function ensureAccess(user, code) {
    const a = await getSnap(F.doc(db, "access", user.uid));
    if (a && a.exists()) { const v = { admin: !!a.data().admin }; try { localStorage.setItem(accKey(user.uid), JSON.stringify(v)); } catch {} return v; }
    try { const c = localStorage.getItem(accKey(user.uid)); if (c && !navigator.onLine) return JSON.parse(c); localStorage.removeItem(accKey(user.uid)); } catch {}
    const r = await callAccess(code ? { code } : {});
    try { localStorage.setItem(accKey(user.uid), JSON.stringify({ admin: !!r.admin })); } catch {}
    return r;
  }
  const accessMsg = e => {
    const m = String((e && e.message) || ""), c = String((e && e.code) || "").replace("functions/", "");
    if (/removed/.test(m)) return "Your access to Pocket Ledger was removed. Ask the person who invited you if this is a mistake.";
    if (c === "permission-denied" || /invite-needed/.test(m)) return "";
    if (c === "not-found") return "That invite code isn't valid. Check it and try again.";
    if (c === "failed-precondition") return m || "That invite can't be used any more. Ask for a new one.";
    return "Couldn't check your invite. Check your connection and try again.";
  };
  return { H, U, getSnap, codeFrom, createPersonal, migrate, joinGroup, loadSpaces, ensureAccess, accessMsg, accKey };
}
