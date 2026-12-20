import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ from: vi.fn(), remove: vi.fn(), role: vi.fn(), upload: vi.fn(), ai: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => ({ inputValidator: (validate: (value: unknown) => unknown) => ({ handler: (handler: (value: { data: unknown }) => unknown) => (input: { data: unknown }) => handler({ data: validate(input.data) }) }) }) }));
vi.mock('@/lib/core.server', () => ({
  db: () => ({ from: mocks.from, storage: { from: () => ({ remove: mocks.remove }) } }),
  requireRole: mocks.role, uploadBase64: mocks.upload, BUCKET: 'private', signRows: vi.fn(), hashPassword: vi.fn(), checkPassword: vi.fn(), newToken: vi.fn(),
}));
vi.mock('@/lib/vidya-ai.server', () => ({ vidyaAI: mocks.ai, extractJson: vi.fn() }));
import { adminVerifyPayment } from '@/lib/admin.functions';
import { submitPayment } from '@/lib/student.functions';

function query(result: unknown) {
  const q = { select: vi.fn(), eq: vi.fn(), insert: vi.fn(), update: vi.fn(), maybeSingle: vi.fn(), single: vi.fn(), then: vi.fn() };
  for (const method of [q.select, q.eq, q.insert, q.update]) method.mockReturnValue(q);
  q.maybeSingle.mockResolvedValue(result); q.single.mockResolvedValue(result);
  q.then.mockImplementation((resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve));
  return q;
}
beforeEach(() => { vi.resetAllMocks(); mocks.role.mockResolvedValue({ subject_id: 'student-1' }); mocks.remove.mockResolvedValue({ error: null }); mocks.upload.mockResolvedValue('receipts/test.png'); });
describe('payment actions', () => {
  it('saves the screenshot and pending ledger before any AI analysis', async () => {
    const student = query({ data: { id: 'student-1', name: 'Student', class_name: 'Class 10' } });
    const lookup = query({ data: null, error: null });
    const insert = query({ data: { id: 'payment-1' }, error: null });
    mocks.from.mockReturnValueOnce(student).mockReturnValueOnce(lookup).mockReturnValueOnce(insert);
    const result = await submitPayment({ data: { token: 'a'.repeat(64), submissionId: '11111111-1111-4111-8111-111111111111', base64: 'a'.repeat(30), mime: 'image/png', amount: 1200, month: 'December 2026' } });
    expect(result).toEqual({ id: 'payment-1', duplicate: false });
    expect(insert.insert).toHaveBeenCalledWith(expect.objectContaining({ amount: 1200, screenshot_path: 'receipts/test.png', student_id: 'student-1' }));
    expect(mocks.ai).not.toHaveBeenCalled();
  });
  it('does not upload or charge again when the same screenshot retries', async () => {
    mocks.from.mockReturnValueOnce(query({ data: { id: 'student-1' } })).mockReturnValueOnce(query({ data: { id: 'payment-1' }, error: null }));
    expect(await submitPayment({ data: { token: 'a'.repeat(64), submissionId: '11111111-1111-4111-8111-111111111111', base64: 'a'.repeat(30), mime: 'image/png', amount: 1200, month: 'December 2026' } })).toEqual({ id: 'payment-1', duplicate: true });
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('deletes the approved screenshot while preserving the permanent text ledger', async () => {
    const approve = query({ data: { id: 'payment-1' }, error: null });
    const clear = query({ error: null });
    mocks.from.mockReturnValueOnce(query({ data: { id: 'payment-1', status: 'pending', screenshot_path: 'receipts/test.png', approved_at: null }, error: null })).mockReturnValueOnce(approve).mockReturnValueOnce(clear);
    expect(await adminVerifyPayment({ data: { token: 'admin-token', id: 'payment-1', status: 'approved' } })).toEqual({ ok: true, purgePending: false });
    expect(approve.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'approved' }));
    expect(mocks.remove).toHaveBeenCalledWith(['receipts/test.png']);
    expect(clear.update).toHaveBeenCalledWith({ screenshot_path: null });
  });
  it('reports cleanup failure without erasing the retry path', async () => {
    mocks.from.mockReturnValueOnce(query({ data: { id: 'payment-1', status: 'pending', screenshot_path: 'receipts/test.png' }, error: null })).mockReturnValueOnce(query({ data: { id: 'payment-1' }, error: null }));
    mocks.remove.mockResolvedValue({ error: new Error('offline') });
    expect(await adminVerifyPayment({ data: { token: 'admin-token', id: 'payment-1', status: 'approved' } })).toEqual({ ok: true, purgePending: true });
    expect(mocks.from).toHaveBeenCalledTimes(2);
  });
});