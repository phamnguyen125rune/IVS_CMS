'use client';

import { ArrowRight } from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import type { Collaborator } from '@/types/collaborator.type';

import '@/features/client/customers/styles/Customers.css';

interface Props {
  partners: Collaborator[];
  columnsPerRow: number;
  loading?: boolean;
}

export default function CustomersView({ partners, columnsPerRow, loading = false }: Props) {
  const visiblePartners = partners
    .filter((partner) => partner.visible)
    .sort((a, b) => a.position - b.position);

  return (
    <div>
      <section
        className="py-16 lg:py-24"
        style={{
          background: `linear-gradient(
            135deg,
            var(--hero-start) 0%,
            var(--hero-middle) 100%
          )`,
        }}
      >
        <div className="mx-auto max-w-7xl px-6 text-center">
          <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary-text">
            Đối tác & Khách hàng
          </div>

          <h1 className="mb-6 font-display text-4xl font-bold text-[var(--dark-text)] lg:text-5xl">
            Đồng hành cùng sự phát triển
          </h1>

          <p className="mx-auto max-w-2xl text-lg text-[var(--dark-text-secondary)]">
            Hơn 500+ doanh nghiệp hàng đầu đã tin tưởng và lựa chọn CMS làm đối tác chiến lược trong
            hành trình chuyển đổi số.
          </p>
        </div>
      </section>

      <section className="bg-surface-secondary py-20">
        <div className="mx-auto max-w-7xl px-6">
          {loading ? (
            <div className="flex justify-center py-16 text-text-muted">
              Đang tải danh sách đối tác...
            </div>
          ) : visiblePartners.length === 0 ? (
            <div className="flex justify-center py-16 text-text-muted">
              Chưa có thông tin đối tác.
            </div>
          ) : (
            <div
              className="customers-grid"
              style={
                {
                  '--columns-per-row': columnsPerRow,
                } as React.CSSProperties
              }
            >
              {visiblePartners.map((partner) => (
                <div key={partner.collabId} className="customer-card">
                  <div className="customer-logo">
                    <img
                      src={partner.companyImage}
                      alt={`Logo ${partner.collabName}`}
                      loading="lazy"
                    />
                  </div>

                  {partner.description && (
                    <div className="customer-tooltip">
                      <div className="customer-tooltip-name">{partner.collabName}</div>
                      <div className="customer-tooltip-description">{partner.description}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-border bg-surface py-16">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="mb-4 font-display text-3xl font-bold text-text">
            Trở thành đối tác của chúng tôi
          </h2>

          <p className="mb-8 text-text-secondary">
            Cùng nhau xây dựng những giải pháp công nghệ mang tính đột phá và tạo ra giá trị bền
            vững cho doanh nghiệp.
          </p>

          <Link
            to="/lien-he"
            className="customer-cta-button inline-flex items-center gap-2 rounded-xl px-8 py-3.5 font-semibold transition-opacity hover:opacity-90"
          >
            Liên hệ hợp tác
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
