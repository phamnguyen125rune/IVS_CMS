'use client';

import { useMemo, useState } from 'react';
import {
  FileText,
  Scale,
  Copyright,
  AlertCircle,
  Mail,
  ChevronDown,
} from 'lucide-react';

type TermSection = {
  id: string;
  title: string;
  summary: string;
  content: string[];
};

const termSections: TermSection[] = [
  {
    id: 'acceptance',
    title: '1. Chấp nhận điều khoản',
    summary: 'Phạm vi áp dụng và sự đồng thuận khi truy cập dịch vụ.',
    content: [
      'Khi truy cập website hoặc sử dụng bất kỳ sản phẩm, dịch vụ nào của CMS, bạn xác nhận rằng mình đã đọc, hiểu và đồng ý bị ràng buộc bởi các Điều khoản sử dụng này.',
      'Nếu bạn không đồng ý với bất kỳ phần nào của điều khoản, vui lòng ngừng truy cập và không sử dụng dịch vụ của chúng tôi.',
    ],
  },
  {
    id: 'usage',
    title: '2. Quyền và nghĩa vụ sử dụng dịch vụ',
    summary: 'Các nguyên tắc khi bạn tương tác với website và hệ thống CMS.',
    content: [
      'Bạn cam kết sử dụng website và dịch vụ cho các mục đích hợp pháp, không vi phạm quy định pháp luật hiện hành hoặc xâm phạm quyền lợi hợp pháp của tổ chức, cá nhân khác.',
      'Nghiêm cấm các hành vi tấn công mạng, phát tán mã độc, thu thập dữ liệu trái phép, làm gián đoạn hoặc gây quá tải cho hệ thống của CMS.',
      'Mọi thông tin bạn cung cấp qua biểu mẫu liên hệ hoặc tài khoản (nếu có) phải đảm bảo tính chính xác và cập nhật.',
    ],
  },
  {
    id: 'account',
    title: '3. Tài khoản và bảo mật truy cập',
    summary: 'Trách nhiệm bảo vệ thông tin đăng nhập của người dùng.',
    content: [
      'Đối với các dịch vụ yêu cầu tài khoản, bạn có trách nhiệm bảo mật thông tin đăng nhập và chịu trách nhiệm cho mọi hoạt động phát sinh dưới tài khoản của mình.',
      'Vui lòng thông báo ngay cho CMS nếu bạn phát hiện hoặc nghi ngờ có hành vi truy cập trái phép vào tài khoản.',
    ],
  },
  {
    id: 'ip',
    title: '4. Quyền sở hữu trí tuệ',
    summary: 'Quyền đối với nội dung, giao diện và tài sản số trên website.',
    content: [
      'Toàn bộ nội dung, thiết kế, mã nguồn, hình ảnh, logo và tài liệu hiển thị trên website thuộc quyền sở hữu của CMS hoặc được cấp phép sử dụng hợp pháp.',
      'Bạn không được sao chép, phân phối, chỉnh sửa hoặc khai thác thương mại bất kỳ nội dung nào khi chưa có sự đồng ý bằng văn bản từ CMS.',
    ],
  },
  {
    id: 'third-party',
    title: '5. Liên kết đến bên thứ ba',
    summary: 'Các trang web hoặc dịch vụ bên ngoài không thuộc quyền kiểm soát của CMS.',
    content: [
      'Website có thể chứa liên kết dẫn đến website hoặc dịch vụ của bên thứ ba nhằm mục đích tham khảo hoặc hỗ trợ tiện ích.',
      'CMS không kiểm soát và không chịu trách nhiệm đối với nội dung, chính sách hoặc hoạt động của các bên thứ ba này.',
    ],
  },
  {
    id: 'liability',
    title: '6. Giới hạn trách nhiệm',
    summary: 'Phạm vi miễn trừ và giới hạn trách nhiệm pháp lý của CMS.',
    content: [
      'CMS nỗ lực duy trì website hoạt động ổn định và thông tin chính xác, tuy nhiên không bảo đảm rằng dịch vụ sẽ hoàn toàn không bị gián đoạn hoặc không có sai sót kỹ thuật.',
      'Trong phạm vi pháp luật cho phép, CMS không chịu trách nhiệm cho các thiệt hại gián tiếp phát sinh từ việc bạn sử dụng hoặc không thể sử dụng dịch vụ.',
    ],
  },
  {
    id: 'termination',
    title: '7. Tạm ngừng và chấm dứt truy cập',
    summary: 'Trường hợp CMS có quyền hạn chế quyền truy cập.',
    content: [
      'CMS có quyền tạm ngừng hoặc chấm dứt quyền truy cập của bạn đối với website hoặc dịch vụ mà không cần báo trước nếu phát hiện hành vi vi phạm các Điều khoản sử dụng này hoặc gây ảnh hưởng đến an toàn hệ thống.',
    ],
  },
  {
    id: 'changes',
    title: '8. Thay đổi điều khoản',
    summary: 'Cập nhật điều khoản theo thời gian và hiệu lực áp dụng.',
    content: [
      'CMS có thể cập nhật, sửa đổi các Điều khoản sử dụng này để phù hợp với sự phát triển của dịch vụ và yêu cầu pháp lý.',
      'Phiên bản cập nhật sẽ được công bố tại trang này cùng ngày sửa đổi gần nhất. Việc bạn tiếp tục sử dụng dịch vụ đồng nghĩa với việc bạn chấp nhận các thay đổi đó.',
    ],
  },
  {
    id: 'law',
    title: '9. Luật áp dụng và giải quyết tranh chấp',
    summary: 'Cơ sở pháp lý giải quyết các vấn đề phát sinh.',
    content: [
      'Các Điều khoản sử dụng này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.',
      'Mọi tranh chấp phát sinh sẽ được ưu tiên giải quyết thông qua thương lượng thiện chí. Trường hợp không đạt được thỏa thuận, tranh chấp sẽ được đưa ra cơ quan có thẩm quyền giải quyết theo quy định.',
    ],
  },
  {
    id: 'contact',
    title: '10. Thông tin liên hệ',
    summary: 'Liên hệ với CMS nếu bạn có câu hỏi về điều khoản sử dụng.',
    content: [
      'Đơn vị tiếp nhận: CMS',
      'Email: support@your-domain.com (thay bằng email chính thức của doanh nghiệp)',
      'Địa chỉ: [Bổ sung địa chỉ doanh nghiệp]',
      'Điện thoại: [Bổ sung số điện thoại liên hệ]',
    ],
  },
];

const highlights = [
  {
    icon: Scale,
    title: 'Sử dụng minh bạch',
    description: 'Quy định rõ ràng về quyền lợi, trách nhiệm của người dùng và CMS.',
  },
  {
    icon: Copyright,
    title: 'Sở hữu trí tuệ',
    description: 'Tôn trọng và bảo vệ bản quyền nội dung, thương hiệu và tài nguyên số.',
  },
  {
    icon: AlertCircle,
    title: 'An toàn hệ thống',
    description: 'Đảm bảo môi trường truy cập lành mạnh, tuân thủ quy định pháp luật.',
  },
];

export default function TermsOfUse() {
  const [expandedSections, setExpandedSections] = useState<string[]>(
    termSections.map((section) => section.id)
  );

  const lastUpdated = '21/12/2026';

  const allExpanded = useMemo(
    () => expandedSections.length === termSections.length,
    [expandedSections]
  );

  const toggleSection = (id: string) => {
    setExpandedSections((current) =>
      current.includes(id) ? current.filter((sectionId) => sectionId !== id) : [...current, id]
    );
  };

  const toggleAllSections = () => {
    setExpandedSections(allExpanded ? [] : termSections.map((section) => section.id));
  };

  return (
    <main style={{ background: 'var(--background)' }}>
      {/* =========================================================
          Hero
          ========================================================= */}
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
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center"
            style={{
              background: 'var(--surface)',
              color: 'var(--primary)',
            }}
          >
            <FileText size={32} />
          </div>

          <p
            className="text-sm font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--primary)' }}
          >
            Quy định sử dụng
          </p>

          <h1 className="font-display text-4xl lg:text-5xl font-bold text-white mb-5">
            Điều khoản sử dụng
          </h1>

          <p
            className="text-lg leading-relaxed max-w-2xl mx-auto"
            style={{ color: 'var(--dark-text-secondary)' }}
          >
            Vui lòng đọc kỹ các điều khoản dưới đây trước khi truy cập website và sử dụng dịch vụ
            của CMS.
          </p>

          <p className="text-sm mt-6" style={{ color: 'var(--dark-text-secondary)' }}>
            Cập nhật lần cuối: {lastUpdated}
          </p>
        </div>
      </section>

      {/* =========================================================
          Key highlights
          ========================================================= */}
      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {highlights.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="p-6 rounded-2xl border"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                  style={{
                    background: 'var(--surface-tertiary)',
                    color: 'var(--primary)',
                  }}
                >
                  <Icon size={22} />
                </div>

                <h2
                  className="font-display font-bold text-lg mb-2"
                  style={{ color: 'var(--text)' }}
                >
                  {title}
                </h2>

                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          Terms content
          ========================================================= */}
      <section className="pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <p
                className="text-sm font-semibold uppercase tracking-widest mb-2"
                style={{ color: 'var(--primary)' }}
              >
                Nội dung điều khoản
              </p>
              <h2
                className="font-display text-2xl lg:text-3xl font-bold"
                style={{ color: 'var(--text)' }}
              >
                Các quy định chung
              </h2>
            </div>

            <button
              type="button"
              onClick={toggleAllSections}
              className="text-sm font-semibold transition-opacity hover:opacity-70"
              style={{ color: 'var(--primary)' }}
            >
              {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
            </button>
          </div>

          <div className="space-y-3">
            {termSections.map((section) => {
              const isExpanded = expandedSections.includes(section.id);

              return (
                <article
                  key={section.id}
                  id={section.id}
                  className="rounded-2xl border overflow-hidden scroll-mt-24"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-expanded={isExpanded}
                    aria-controls={`${section.id}-content`}
                    className="w-full flex items-center justify-between gap-4 p-5 lg:p-6 text-left"
                  >
                    <span className="min-w-0">
                      <span
                        className="block font-display font-bold text-base lg:text-lg"
                        style={{ color: 'var(--text)' }}
                      >
                        {section.title}
                      </span>
                      <span className="block text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        {section.summary}
                      </span>
                    </span>

                    <ChevronDown
                      size={20}
                      className={`flex-shrink-0 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      style={{ color: 'var(--primary)' }}
                    />
                  </button>

                  {isExpanded && (
                    <div id={`${section.id}-content`} className="px-5 lg:px-6 pb-6">
                      <div
                        className="border-t pt-5 space-y-3"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        {section.content.map((paragraph, index) => (
                          <p
                            key={`${section.id}-${index}`}
                            className="text-sm lg:text-base leading-7"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          Contact CTA
          ========================================================= */}
      <section className="py-14" style={{ background: 'var(--surface)' }}>
        <div className="max-w-4xl mx-auto px-6">
          <div
            className="rounded-3xl p-7 lg:p-10 flex flex-col md:flex-row md:items-center gap-6"
            style={{
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center"
              style={{
                background: 'var(--surface)',
                color: 'var(--primary)',
              }}
            >
              <Mail size={25} />
            </div>

            <div className="flex-1">
              <h2 className="font-display text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
                Bạn có câu hỏi về điều khoản sử dụng?
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Hãy liên hệ với CMS để được giải đáp chi tiết về các quy định và quyền lợi khi sử
                dụng dịch vụ.
              </p>
            </div>

            <a
              href="mailto:support@your-domain.com"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-opacity hover:opacity-80"
              style={{
                background: 'var(--primary-button-background)',
                color: 'var(--primary-button-text)',
              }}
            >
              Liên hệ CMS <Mail size={16} />
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}