import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Badge, ErrorState, Modal, Skeleton, StatCards } from '@/components/ui';
import { payrollApi, type PayslipDto } from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtMoneyExact, monthName } from '@/utils/format';

interface PayslipModalProps {
  detailId?: number | null;
  preloaded?: PayslipDto | null;
  onClose: () => void;
}

export function PayslipModal({ detailId, preloaded, onClose }: PayslipModalProps) {
  const q = useQuery({
    queryKey: ['payslip', detailId],
    queryFn: () => payrollApi.getPayslip(detailId!).then((r) => r.data!),
    enabled: !!detailId && !preloaded,
  });

  const data = preloaded ?? q.data;

  const handleDownload = async () => {
    if (!data || data.detailId <= 0) return;
    try {
      await payrollApi.downloadPayslipPdf(
        data.detailId,
        `payslip-${data.employeeCode}-${data.year}-${String(data.month).padStart(2, '0')}.pdf`
      );
    } catch (err) {
      toast.error(apiError(err, 'Failed to download PDF'));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={data ? `Payslip · ${data.employeeName}` : 'Payslip Details'}
      subtitle={
        data
          ? `${monthName(data.month, data.year)} · ${data.employeeCode} · ${data.departmentName}`
          : undefined
      }
      footer={
        <>
          {data && data.detailId > 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={handleDownload}
              style={{ padding: '8px 16px' }}
            >
              <Download size={14} /> Download PDF
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Close
          </button>
        </>
      }
    >
      {q.isLoading && !data ? (
        <Skeleton height={240} />
      ) : q.isError && !data ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : data ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.7)' }}>
              <strong>{data.companyName}</strong> · {data.designationName} ({data.gradeName})
            </div>
            <Badge variant={data.runStatus === 'Final' ? 'success' : 'warning'}>
              {data.runStatus === 'Final' ? 'Finalized' : 'Provisional Draft'}
            </Badge>
          </div>

          <StatCards
            items={[
              { key: 'present', label: 'Present Days', value: data.presentDays },
              {
                key: 'absent',
                label: 'Absent / Effective',
                value: `${data.absentDays} / ${data.effectiveAbsentDays}`,
              },
              { key: 'ot', label: 'Payable OT Hrs', value: data.payableOtHours },
              { key: 'gross', label: 'Gross Salary', value: fmtMoneyExact(data.grossSalary) },
              { key: 'net', label: 'Net Payable', value: fmtMoneyExact(data.netSalary) },
            ]}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 12,
            }}
          >
            <LineSection title="Earnings" lines={data.earningsLines} />
            <LineSection title="Deductions & Funds" lines={data.deductionLines} />
          </div>

          {data.lessFromGrossLines.length > 0 && (
            <LineSection title="Attendance Adjustments (Less from Gross)" lines={data.lessFromGrossLines} />
          )}

          {data.employerContributions.length > 0 && (
            <LineSection
              title="Employer Contributions (Informational)"
              lines={data.employerContributions}
            />
          )}

          {data.netClampedToZero && (
            <div
              className="card"
              style={{
                padding: '10px 14px',
                background: '#fef2f2',
                borderColor: '#fecaca',
                color: '#b91c1c',
                fontSize: 13,
              }}
            >
              Total deductions exceeded gross salary; net salary was clamped to PKR 0.00 per company policy.
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function LineSection({
  title,
  lines,
}: {
  title: string;
  lines: Array<{ name: string; amount: number; meta?: string | null }>;
}) {
  return (
    <div
      style={{
        border: '1px solid rgba(18,23,24,0.1)',
        borderRadius: 'var(--radius-cards)',
        padding: 12,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{title}</div>
      {lines.length === 0 ? (
        <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)' }}>None</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {lines.map((l, idx) => (
            <div
              key={`${l.name}-${idx}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 13,
                borderBottom: '1px solid rgba(18,23,24,0.06)',
                paddingBottom: 4,
              }}
            >
              <span>
                {l.name}
                {l.meta ? (
                  <span style={{ color: 'rgba(18,23,24,0.55)', fontSize: 12 }}> ({l.meta})</span>
                ) : null}
              </span>
              <strong>{fmtMoneyExact(l.amount)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
