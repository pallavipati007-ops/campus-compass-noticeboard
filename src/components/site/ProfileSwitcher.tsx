import { Link } from '@tanstack/react-router';
import { useSession } from '@/lib/session';
import { useLang } from '@/lib/i18n';
export function ProfileSwitcher() {
  const { profiles, me, token, setToken, offline } = useSession(); const { lang } = useLang();
  if (!me) return null;
  return <div className="no-print border-b bg-card"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
    <span className="min-w-0 break-words text-sm font-semibold">{lang === 'or' ? 'ନମସ୍କାର' : 'Welcome'}, {me.name}<span className="ml-2 text-muted-foreground">{me.className || me.designation}</span></span>
    <div className="flex max-w-full items-center gap-3"><select aria-label={lang === 'or' ? 'ପ୍ରୋଫାଇଲ୍ ବାଛନ୍ତୁ' : 'Switch profile'} value={token ?? ''} className="h-9 max-w-48 rounded-md border bg-background px-2 text-sm" onChange={e => setToken(e.target.value)}>
      {!profiles.some(p => p.token === token) && <option value={token ?? ''}>{me.name}</option>}
      {profiles.map(p => <option key={p.token} value={p.token}>{p.me.name} · {p.me.className || p.me.designation || p.me.role}</option>)}
    </select>{!offline && <Link to="/login" search={{ add: true }} className="text-sm font-semibold text-primary">{lang === 'or' ? '+ ପ୍ରୋଫାଇଲ୍ ଯୋଡ଼ନ୍ତୁ' : '+ Add profile'}</Link>}</div>
  </div></div>;
}
