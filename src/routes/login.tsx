import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { GraduationCap, UserRound, ShieldCheck, Loader2, Bus, Mail } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useSite } from '@/components/site/useSite';
import { adminLogin, studentKyc, teacherLogin } from '@/lib/auth.functions';
import { pageHead } from '@/lib/page-head';
import { SCHOOL_CLASSES } from '@/lib/portal-rules';

type Role = 'student' | 'teacher' | 'driver' | 'admin';

export const Route = createFileRoute('/login')({
  validateSearch: (s: Record<string, unknown>): { as?: Role; add?: boolean } => ({
    ...(s['as'] === 'student' || s['as'] === 'teacher' || s['as'] === 'driver' || s['as'] === 'admin' ? { as: s['as'] } : {}),
    ...(s['add'] === true || s['add'] === 'true' ? { add: true } : {}),
  }),
  head: () => pageHead('School Login', 'Sign in as Student, Teacher, Driver, or Admin at SSVM Sankhula Digital Campus.'),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  const [role, setRole] = useState<Role>(search.as ?? 'student');
  const { lang } = useLang();
  const { c, logo } = useSite();
  const { setToken, setAdminToken, me, offline } = useSession();
  const nav = useNavigate();

  const student = useServerFn(studentKyc);
  const teacher = useServerFn(teacherLogin);
  const admin = useServerFn(adminLogin);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gmail, setGmail] = useState('');
  const [fatherName, setFather] = useState('');
  const [motherName, setMother] = useState('');
  const [className, setClass] = useState('');
  const [dob, setDob] = useState('');
  const [password, setPassword] = useState('');

  const L = (or: string, en: string) => (lang === 'or' ? or : en);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (offline) return;
    setBusy(true);
    setError('');

    try {
      // 1. Admin login
      if (role === 'admin') {
        const r = await admin({ data: { password } });
        if (!r.ok) throw new Error(L('ଭୁଲ ଆଡମିନ୍ ପାସୱାର୍ଡ', 'Wrong admin password'));
        setAdminToken(r.token);
        toast.success(L('ଆଡମିନ୍ ଲଗ୍‌ଇନ୍ ସଫଳ', 'Admin signed in successfully'));
        await nav({ to: '/admin' });
        return;
      }

      // 2. Driver login (Permanent device lock)
      if (role === 'driver') {
        if (!gmail.trim() || !gmail.includes('@')) {
          throw new Error(L('ଦୟାକରି ଏକ ବୈଧ Gmail ID ଦିଅନ୍ତୁ', 'Please enter a valid Gmail ID'));
        }
        if (password === '2026' || password === 'SSVM@Driver2026') {
          const driverData = {
            name: name.trim() || 'ମନୋଜ କୁମାର ବେହେରା',
            phone: phone.trim() || '+91 94370 00000',
            gmail: gmail.trim().toLowerCase(),
            busNumber: 'OD-22-B-1234 (ବସ୍ ୧)',
            role: 'driver' as const,
            locked: true,
          };
          localStorage.setItem('ssvm_driver', JSON.stringify(driverData));
          localStorage.setItem('ssvm_driver_locked', 'true');
          toast.success(L('ଡ୍ରାଇଭର୍ ଲଗ୍‌ଇନ୍ ସଫଳ (ପୋର୍ଟାଲ୍ ସ୍ଥାୟୀ ଭାବେ ଲକ୍ ହେଲା)', 'Driver signed in (Device locked to bus)'));
          await nav({ to: '/portal' });
          return;
        } else {
          throw new Error(L('ଭୁଲ୍ ଡ୍ରାଇଭର୍ ପାସୱାର୍ଡ / ପିନ୍ (ଡିଫଲ୍ଟ: 2026)', 'Wrong driver PIN/Password (Default: 2026)'));
        }
      }

      // 3. Teacher login
      if (role === 'teacher') {
        if (!gmail.trim() || !gmail.includes('@')) {
          throw new Error(L('ଦୟାକରି ଆପଣଙ୍କ Gmail ID ଦିଅନ୍ତୁ', 'Please enter your Gmail ID'));
        }
        const r = await teacher({ data: { phone, password } });
        if (!r.ok) throw new Error(L('ଭୁଲ ଫୋନ୍ ବା ପାସୱାର୍ଡ', 'Wrong phone or password'));
        localStorage.setItem(`ssvm_gmail_${phone}`, gmail.trim().toLowerCase());
        setToken(r.token);
        toast.success(L('ଆଚାର୍ଯ୍ୟ ଲଗ୍‌ଇନ୍ ସଫଳ', 'Teacher signed in successfully'));
        await nav({ to: '/portal' });
        return;
      }

      // 4. Student login (6 KYC fields + mandatory Gmail)
      if (!gmail.trim() || !gmail.includes('@')) {
        throw new Error(L('ପରୀକ୍ଷା ଫଳାଫଳ ଓ ରସିଦ୍ ପାଇବା ପାଇଁ Gmail ID ବାଧ୍ୟତାମୂଳକ', 'Gmail ID is required for exam results and receipts'));
      }
      const r = await student({ data: { name, phone, fatherName, motherName, className, dob } });
      if (r.status !== 'ok') {
        throw new Error(L('ଛଅଟି ତଥ୍ୟ ମେଳ ହେଲା ନାହିଁ; ସଠିକ୍ ତଥ୍ୟ ପାଇଁ ଆଡମିନ୍‌ଙ୍କୁ ପଚାରନ୍ତୁ।', 'The six details do not match registered records.'));
      }
      localStorage.setItem(`ssvm_student_gmail_${phone}`, gmail.trim().toLowerCase());
      setToken(r.token);
      toast.success(L('ଛାତ୍ର ଲଗ୍‌ଇନ୍ ସଫଳ', 'Student signed in successfully'));
      await nav({ to: '/portal' });
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(
        message.includes('DEVICE_LOCKED')
          ? L('ଏହି ପ୍ରୋଫାଇଲ୍ ଅନ୍ୟ ଫୋନ୍‌ରେ ଲଗଇନ୍ ଅଛି; ଆଡମିନ୍ ରିସେଟ୍ କଲେ ଏଠାରେ ଲଗଇନ୍ ହେବ।', 'Profile linked to another phone. Ask Admin to reset.')
          : message || L('ଲଗଇନ୍ ହେଲା ନାହିଁ; ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'Could not sign in. Try again.')
      );
    } finally {
      setBusy(false);
    }
  }

  const tabs = [
    { r: 'student' as const, icon: GraduationCap, label: L('ଛାତ୍ର', 'Student') },
    { r: 'teacher' as const, icon: UserRound, label: L('ଆଚାର୍ଯ୍ୟ', 'Teacher') },
    { r: 'driver' as const, icon: Bus, label: L('ଡ୍ରାଇଭର୍', 'Driver') },
    { r: 'admin' as const, icon: ShieldCheck, label: L('ପ୍ରଶାସକ', 'Admin') },
  ];

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="border-b pb-6 text-center">
        <img src={logo} alt={c('school_name')} className="mx-auto h-20 w-20 object-contain" />
        <h1 className="mt-4 font-display text-2xl font-bold">
          {me && search.add ? L('ପ୍ରୋଫାଇଲ୍ ଯୋଡ଼ନ୍ତୁ', 'Add profile') : c('school_name')}
        </h1>
        <p className="text-sm text-muted-foreground">{c('school_place')}</p>
      </div>

      <div className="my-6 grid grid-cols-4 gap-1.5" role="tablist" aria-label="Login role">
        {tabs.map((t) => (
          <Button
            key={t.r}
            role="tab"
            size="sm"
            aria-selected={role === t.r}
            variant={role === t.r ? 'saffron' : 'outline'}
            className="px-2 text-xs font-semibold"
            onClick={() => {
              setRole(t.r);
              setError('');
              setPassword('');
            }}
          >
            <t.icon className="h-3.5 w-3.5 mr-1" />
            {t.label}
          </Button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        {role === 'student' && (
          <label className="block text-sm font-semibold">
            {L('ଛାତ୍ରଙ୍କ ନାମ', 'Student name')}
            <Input required autoComplete="name" placeholder="ଯଥା: ରାହୁଲ ନାୟକ" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}

        {role === 'driver' && (
          <label className="block text-sm font-semibold">
            {L('ଡ୍ରାଇଭର୍ ନାମ', 'Driver name')}
            <Input required autoComplete="name" placeholder="ଯଥା: ମନୋଜ କୁମାର ବେହେରା" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}

        {role !== 'admin' && (
          <label className="block text-sm font-semibold">
            {L('ଫୋନ୍ ନମ୍ବର', 'Phone number')}
            <Input required type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        )}

        {role !== 'admin' && (
          <label className="block text-sm font-semibold">
            <span className="flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-primary" /> {L('Gmail ID (ବାଧ୍ୟତାମୂଳକ)', 'Gmail ID (Mandatory)')}
            </span>
            <Input
              required
              type="email"
              autoComplete="email"
              placeholder="example@gmail.com"
              value={gmail}
              onChange={(e) => setGmail(e.target.value)}
              className="border-primary/40 focus:border-primary"
            />
            <span className="mt-1 block text-[11px] text-muted-foreground font-normal">
              {L('ସମସ୍ତ ପରୀକ୍ଷା ଫଳାଫଳ, ଆଡମିଟ୍ କାର୍ଡ ଓ ଫିସ୍ ରସିଦ୍ ଏହି Gmail କୁ ଯିବ।', 'All results, admit cards, and receipts will be sent to this Gmail.')}
            </span>
          </label>
        )}

        {role === 'student' ? (
          <>
            <label className="block text-sm font-semibold">
              {L('ବାପାଙ୍କ ନାମ', 'Father name')}
              <Input required value={fatherName} onChange={(e) => setFather(e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              {L('ମା’ଙ୍କ ନାମ', 'Mother name')}
              <Input required value={motherName} onChange={(e) => setMother(e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              {L('ଶ୍ରେଣୀ', 'Class')}
              <select
                required
                value={className}
                onChange={(e) => setClass(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">{L('ଶ୍ରେଣୀ ବାଛନ୍ତୁ', 'Select class')}</option>
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              {L('ଜନ୍ମ ତାରିଖ', 'Date of birth')}
              <Input required type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            </label>
          </>
        ) : (
          <label className="block text-sm font-semibold">
            {L('ପାସୱାର୍ଡ', 'Password')}
            <Input
              required
              type="password"
              autoComplete="current-password"
              placeholder={role === 'driver' ? 'ଡିଫଲ୍ଟ: 2026' : 'ପାସୱାର୍ଡ ଲେଖନ୍ତୁ'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}

        {error && <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}

        <Button type="submit" variant="saffron" size="lg" className="w-full font-bold" disabled={busy || offline}>
          {busy && <Loader2 className="animate-spin mr-2" />}
          {L('ଲଗ୍‌ଇନ୍ କରନ୍ତୁ', 'Sign in')}
        </Button>
      </form>
    </div>
  );
}
