'use client';

import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  LockKeyhole,
  Database,
  UserCheck,
<<<<<<< Updated upstream
=======
  Cookie,
>>>>>>> Stashed changes
  Mail,
  ChevronDown,
} from 'lucide-react';

type PolicySection = {
  id: string;
  title: string;
  summary: string;
  content: string[];
};

const policySections: PolicySection[] = [
  {
    id: 'scope',
    title: '1. Giới thiệu',
    summary: 'Phạm vi áp dụng của Chính sách bảo mật.',
    content: [
      'CMS tôn trọng quyền riêng tư và cam kết bảo vệ thông tin cá nhân của khách hàng, đối tác và người truy cập website.',
      'Chính sách này mô tả những loại thông tin có thể được thu thập, cách CMS sử dụng, lưu trữ, bảo vệ và chia sẻ thông tin đó khi bạn sử dụng website hoặc dịch vụ của chúng tôi.',
      'Khi tiếp tục truy cập hoặc sử dụng dịch vụ, bạn xác nhận rằng mình đã đọc và hiểu nội dung Chính sách bảo mật này.',
    ],
  },
  {
    id: 'collection',
    title: '2. Thông tin chúng tôi thu thập',
    summary: 'Các nhóm dữ liệu có thể được thu thập trong quá trình bạn sử dụng dịch vụ.',
    content: [
      'Thông tin do bạn cung cấp: họ và tên, địa chỉ email, số điện thoại, tên doanh nghiệp, nội dung liên hệ và các thông tin khác mà bạn chủ động gửi cho CMS.',
      'Thông tin kỹ thuật: địa chỉ IP, loại trình duyệt, thiết bị, hệ điều hành, thời gian truy cập, các trang đã xem và dữ liệu nhật ký hệ thống.',
      'Thông tin phát sinh trong quá trình sử dụng dịch vụ: lịch sử trao đổi, yêu cầu hỗ trợ và các thông tin cần thiết để cung cấp hoặc cải thiện dịch vụ.',
      'CMS chỉ yêu cầu những thông tin cần thiết cho mục đích xử lý tương ứng. Vui lòng không gửi thông tin nhạy cảm nếu biểu mẫu hoặc dịch vụ không yêu cầu.',
    ],
  },
  {
    id: 'purpose',
    title: '3. Mục đích sử dụng thông tin',
    summary: 'Thông tin được sử dụng để vận hành, hỗ trợ và cải thiện dịch vụ.',
    content: [
      'Tiếp nhận và phản hồi yêu cầu tư vấn, liên hệ hoặc hỗ trợ từ bạn.',
      'Cung cấp, vận hành, duy trì và cải thiện website cũng như các sản phẩm, dịch vụ của CMS.',
      'Thông báo về thay đổi dịch vụ, cập nhật chính sách hoặc các vấn đề có liên quan đến tài khoản và giao dịch.',
      'Phát hiện, ngăn chặn hành vi gian lận, truy cập trái phép hoặc hành vi có thể gây ảnh hưởng đến an toàn hệ thống.',
      'Thực hiện nghĩa vụ theo quy định pháp luật và giải quyết các tranh chấp phát sinh (nếu có).',
    ],
  },
  {
    id: 'cookies',
    title: '4. Cookie và công nghệ tương tự',
    summary: 'Cách website có thể sử dụng cookie để ghi nhớ tùy chọn và cải thiện trải nghiệm.',
    content: [
      'Website có thể sử dụng cookie hoặc công nghệ tương tự để ghi nhớ tùy chọn, duy trì phiên truy cập, đo lường hiệu suất và phân tích cách người dùng tương tác với website.',
      'Bạn có thể điều chỉnh trình duyệt để từ chối hoặc thông báo khi cookie được lưu. Một số chức năng của website có thể không hoạt động đầy đủ nếu bạn tắt cookie cần thiết.',
    ],
  },
  {
    id: 'sharing',
    title: '5. Chia sẻ thông tin',
    summary: 'CMS không bán thông tin cá nhân của bạn.',
    content: [
      'CMS không bán hoặc cho thuê thông tin cá nhân của bạn cho bên thứ ba.',
      'Thông tin có thể được chia sẻ với nhà cung cấp dịch vụ, đối tác kỹ thuật hoặc đơn vị hỗ trợ có liên quan, trong phạm vi cần thiết để vận hành dịch vụ và với yêu cầu bảo mật phù hợp.',
      'CMS có thể cung cấp thông tin khi có yêu cầu hợp pháp từ cơ quan nhà nước có thẩm quyền hoặc khi cần thiết để bảo vệ quyền, tài sản và an toàn của CMS, người dùng hoặc cộng đồng.',
    ],
  },
  {
    id: 'security',
    title: '6. Lưu trữ và bảo mật thông tin',
    summary: 'Các nguyên tắc bảo vệ dữ liệu trong quá trình lưu trữ và xử lý.',
    content: [
      'CMS áp dụng các biện pháp quản lý, kỹ thuật và tổ chức phù hợp nhằm hạn chế nguy cơ truy cập, sử dụng, thay đổi, tiết lộ hoặc phá hủy thông tin trái phép.',
      'Thông tin được lưu trữ trong khoảng thời gian cần thiết để phục vụ mục đích thu thập, cung cấp dịch vụ, giải quyết yêu cầu hoặc đáp ứng nghĩa vụ pháp lý.',
      'Mặc dù CMS nỗ lực bảo vệ thông tin, không có phương thức truyền tải hoặc lưu trữ dữ liệu nào có thể bảo đảm an toàn tuyệt đối. Bạn nên bảo vệ thông tin đăng nhập và thông báo cho CMS nếu phát hiện dấu hiệu bất thường.',
    ],
  },
  {
    id: 'rights',
    title: '7. Quyền của người dùng',
    summary: 'Bạn có thể gửi yêu cầu liên quan đến thông tin cá nhân của mình.',
    content: [
      'Tùy theo quy định pháp luật áp dụng, bạn có thể yêu cầu truy cập, cập nhật, chỉnh sửa hoặc xóa thông tin cá nhân; yêu cầu hạn chế hoặc phản đối một số hoạt động xử lý; hoặc rút lại sự đồng ý đã cung cấp trước đó.',
      'CMS có thể cần xác minh danh tính và kiểm tra cơ sở pháp lý trước khi xử lý yêu cầu. Một số thông tin có thể cần được tiếp tục lưu trữ để thực hiện nghĩa vụ pháp lý hoặc giải quyết tranh chấp.',
      'Để thực hiện quyền của mình, vui lòng liên hệ CMS theo thông tin tại mục Liên hệ.',
    ],
  },
  {
    id: 'third-party',
    title: '8. Liên kết đến website bên thứ ba',
    summary: 'Các website bên ngoài có thể áp dụng chính sách riêng.',
    content: [
      'Website của CMS có thể chứa liên kết đến website hoặc dịch vụ do bên thứ ba vận hành. CMS không kiểm soát và không chịu trách nhiệm về nội dung, chính sách bảo mật hoặc cách thức xử lý dữ liệu của các bên đó.',
      'Bạn nên xem xét chính sách bảo mật của từng website bên thứ ba trước khi cung cấp thông tin cá nhân.',
    ],
  },
  {
    id: 'changes',
    title: '9. Thay đổi Chính sách bảo mật',
    summary: 'Chính sách có thể được cập nhật theo hoạt động và yêu cầu pháp lý.',
    content: [
      'CMS có thể sửa đổi hoặc cập nhật Chính sách bảo mật này để phản ánh thay đổi trong hoạt động, dịch vụ hoặc quy định pháp luật.',
      'Phiên bản mới sẽ được đăng tải trên website cùng ngày cập nhật. Việc bạn tiếp tục sử dụng dịch vụ sau khi chính sách được cập nhật được xem là bạn đã tiếp nhận nội dung mới, trong phạm vi pháp luật cho phép.',
    ],
  },
  {
    id: 'contact',
    title: '10. Thông tin liên hệ',
    summary: 'Liên hệ với CMS nếu bạn có câu hỏi hoặc yêu cầu về quyền riêng tư.',
    content: [
      'Đơn vị tiếp nhận: CMS',
      'Email: privacy@your-domain.com (thay bằng email chính thức của doanh nghiệp)',
      'Địa chỉ: [Bổ sung địa chỉ doanh nghiệp]',
      'Điện thoại: [Bổ sung số điện thoại liên hệ]',
      'Vui lòng mô tả rõ yêu cầu để CMS có thể tiếp nhận và phản hồi trong thời gian phù hợp.',
    ],
  },
];

const highlights = [
  {
    icon: Database,
    title: 'Minh bạch dữ liệu',
    description: 'Thông tin được thu thập và sử dụng theo các mục đích được nêu trong chính sách.',
  },
  {
    icon: LockKeyhole,
    title: 'Bảo vệ thông tin',
    description: 'Áp dụng biện pháp phù hợp để hạn chế truy cập và sử dụng dữ liệu trái phép.',
  },
  {
    icon: UserCheck,
    title: 'Tôn trọng quyền riêng tư',
    description: 'Tiếp nhận yêu cầu của người dùng liên quan đến thông tin cá nhân.',
  },
];

export default function PrivacyPolicy() {
  const [expandedSections, setExpandedSections] = useState<string[]>(
    policySections.map((section) => section.id)
  );

  const lastUpdated = '16/12/2026';

  const allExpanded = useMemo(
    () => expandedSections.length === policySections.length,
    [expandedSections]
  );

  const toggleSection = (id: string) => {
    setExpandedSections((current) =>
      current.includes(id) ? current.filter((sectionId) => sectionId !== id) : [...current, id]
    );
  };

  const toggleAllSections = () => {
    setExpandedSections(allExpanded ? [] : policySections.map((section) => section.id));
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
            <ShieldCheck size={32} />
          </div>

          <p
            className="text-sm font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--primary)' }}
          >
            Quyền riêng tư của bạn
          </p>

          <h1 className="font-display text-4xl lg:text-5xl font-bold text-white mb-5">
            Chính sách bảo mật
          </h1>

          <p
            className="text-lg leading-relaxed max-w-2xl mx-auto"
            style={{ color: 'var(--dark-text-secondary)' }}
          >
            CMS cam kết tôn trọng quyền riêng tư và bảo vệ thông tin của bạn trong quá trình truy
            cập website và sử dụng dịch vụ.
          </p>

          <p className="text-sm mt-6" style={{ color: 'var(--dark-text-secondary)' }}>
            Cập nhật lần cuối: {lastUpdated}
          </p>
        </div>
      </section>

      {/* =========================================================
          Privacy commitments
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
          Policy content
          ========================================================= */}
      <section className="pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <p
                className="text-sm font-semibold uppercase tracking-widest mb-2"
                style={{ color: 'var(--primary)' }}
              >
                Nội dung chính sách
              </p>
              <h2
                className="font-display text-2xl lg:text-3xl font-bold"
                style={{ color: 'var(--text)' }}
              >
                Các điều khoản bảo mật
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
            {policySections.map((section) => {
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
                Bạn có câu hỏi về quyền riêng tư?
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Hãy liên hệ với CMS để gửi câu hỏi hoặc yêu cầu liên quan đến thông tin cá nhân của
                bạn.
              </p>
            </div>

            <a
              href="mailto:privacy@your-domain.com"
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
