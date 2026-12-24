import type { LegalDocumentData, LegalDocumentKind } from '@/types/legal-document.type';

export const DEFAULT_LEGAL_DOCUMENTS: Record<LegalDocumentKind, LegalDocumentData> = {
  privacy: {
    kind: 'privacy',
    hero: {
      eyebrow: 'Quyền riêng tư của bạn',
      title: 'Chính sách bảo mật',
      description:
        'CMS cam kết tôn trọng quyền riêng tư và bảo vệ thông tin của bạn trong quá trình truy cập website và sử dụng dịch vụ.',
      lastUpdated: '16/12/2026',
    },
    content: { eyebrow: 'Nội dung chính sách', title: 'Các điều khoản bảo mật' },
    values: {
      badge: 'Cam kết bảo mật',
      title: 'Cam kết bảo vệ quyền riêng tư',
      description:
        'CMS tôn trọng quyền riêng tư và bảo vệ thông tin của bạn trong quá trình sử dụng dịch vụ.',
      bgStyle: 'background',
      columns: 3,
      displayOrder: -1,
      isActive: true,
    },
    highlights: [
      {
        id: 'transparency',
        icon: 'Database',
        iconColor: '#2563EB',
        title: 'Minh bạch dữ liệu',
        description:
          'Thông tin được thu thập và sử dụng theo các mục đích được nêu trong chính sách.',
        displayOrder: 0,
        isActive: true,
      },
      {
        id: 'protection',
        icon: 'LockKeyhole',
        iconColor: '#16A34A',
        title: 'Bảo vệ thông tin',
        description: 'Áp dụng biện pháp phù hợp để hạn chế truy cập và sử dụng dữ liệu trái phép.',
        displayOrder: 1,
        isActive: true,
      },
      {
        id: 'privacy',
        icon: 'UserCheck',
        iconColor: '#7C3AED',
        title: 'Tôn trọng quyền riêng tư',
        description: 'Tiếp nhận yêu cầu của người dùng liên quan đến thông tin cá nhân.',
        displayOrder: 2,
        isActive: true,
      },
    ],
    footer: {
      title: 'Bạn có câu hỏi về quyền riêng tư?',
      description:
        'Hãy liên hệ với CMS để gửi câu hỏi hoặc yêu cầu liên quan đến thông tin cá nhân của bạn.',
      email: 'privacy@your-domain.com',
    },
    seo: {
      title: 'Chính sách bảo mật | CMS',
      description: 'Chính sách bảo mật và quyền riêng tư của CMS.',
      keywords: 'chính sách bảo mật, quyền riêng tư, CMS',
      ogImageUrl: '',
    },
    sections: [
      {
        id: 'scope',
        title: '1. Giới thiệu',
        summary: 'Phạm vi áp dụng của Chính sách bảo mật.',
        content: [
          'CMS tôn trọng quyền riêng tư và cam kết bảo vệ thông tin cá nhân của khách hàng, đối tác và người truy cập website.',
          'Chính sách này mô tả những loại thông tin có thể được thu thập, cách CMS sử dụng, lưu trữ, bảo vệ và chia sẻ thông tin đó khi bạn sử dụng website hoặc dịch vụ của chúng tôi.',
          'Khi tiếp tục truy cập hoặc sử dụng dịch vụ, bạn xác nhận rằng mình đã đọc và hiểu nội dung Chính sách bảo mật này.',
        ],
        displayOrder: 0,
        isActive: true,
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
        displayOrder: 1,
        isActive: true,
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
        displayOrder: 2,
        isActive: true,
      },
      {
        id: 'cookies',
        title: '4. Cookie và công nghệ tương tự',
        summary: 'Cách website có thể sử dụng cookie để ghi nhớ tùy chọn và cải thiện trải nghiệm.',
        content: [
          'Website có thể sử dụng cookie hoặc công nghệ tương tự để ghi nhớ tùy chọn, duy trì phiên truy cập, đo lường hiệu suất và phân tích cách người dùng tương tác với website.',
          'Bạn có thể điều chỉnh trình duyệt để từ chối hoặc thông báo khi cookie được lưu. Một số chức năng của website có thể không hoạt động đầy đủ nếu bạn tắt cookie cần thiết.',
        ],
        displayOrder: 3,
        isActive: true,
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
        displayOrder: 4,
        isActive: true,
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
        displayOrder: 5,
        isActive: true,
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
        displayOrder: 6,
        isActive: true,
      },
      {
        id: 'third-party',
        title: '8. Liên kết đến website bên thứ ba',
        summary: 'Các website bên ngoài có thể áp dụng chính sách riêng.',
        content: [
          'Website của CMS có thể chứa liên kết đến website hoặc dịch vụ do bên thứ ba vận hành. CMS không kiểm soát và không chịu trách nhiệm về nội dung, chính sách bảo mật hoặc cách thức xử lý dữ liệu của các bên đó.',
          'Bạn nên xem xét chính sách bảo mật của từng website bên thứ ba trước khi cung cấp thông tin cá nhân.',
        ],
        displayOrder: 7,
        isActive: true,
      },
      {
        id: 'changes',
        title: '9. Thay đổi Chính sách bảo mật',
        summary: 'Chính sách có thể được cập nhật theo hoạt động và yêu cầu pháp lý.',
        content: [
          'CMS có thể sửa đổi hoặc cập nhật Chính sách bảo mật này để phản ánh thay đổi trong hoạt động, dịch vụ hoặc quy định pháp luật.',
          'Phiên bản mới sẽ được đăng tải trên website cùng ngày cập nhật. Việc bạn tiếp tục sử dụng dịch vụ sau khi chính sách được cập nhật được xem là bạn đã tiếp nhận nội dung mới, trong phạm vi pháp luật cho phép.',
        ],
        displayOrder: 8,
        isActive: true,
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
        displayOrder: 9,
        isActive: true,
      },
    ],
  },
  terms: {
    kind: 'terms',
    hero: {
      eyebrow: 'Quy định sử dụng',
      title: 'Điều khoản sử dụng',
      description:
        'Vui lòng đọc kỹ các điều khoản dưới đây trước khi truy cập website và sử dụng dịch vụ của CMS.',
      lastUpdated: '21/12/2026',
    },
    content: { eyebrow: 'Nội dung điều khoản', title: 'Các quy định chung' },
    values: {
      badge: 'Nguyên tắc sử dụng',
      title: 'Sử dụng dịch vụ minh bạch và an toàn',
      description: 'Các nguyên tắc cốt lõi khi bạn tương tác với website và dịch vụ CMS.',
      bgStyle: 'background',
      columns: 3,
      displayOrder: -1,
      isActive: true,
    },
    highlights: [
      {
        id: 'transparent-use',
        icon: 'Scale',
        iconColor: '#2563EB',
        title: 'Sử dụng minh bạch',
        description: 'Quy định rõ ràng về quyền lợi, trách nhiệm của người dùng và CMS.',
        displayOrder: 0,
        isActive: true,
      },
      {
        id: 'intellectual-property',
        icon: 'Copyright',
        iconColor: '#7C3AED',
        title: 'Sở hữu trí tuệ',
        description: 'Tôn trọng và bảo vệ bản quyền nội dung, thương hiệu và tài nguyên số.',
        displayOrder: 1,
        isActive: true,
      },
      {
        id: 'system-safety',
        icon: 'AlertCircle',
        iconColor: '#16A34A',
        title: 'An toàn hệ thống',
        description: 'Đảm bảo môi trường truy cập lành mạnh, tuân thủ quy định pháp luật.',
        displayOrder: 2,
        isActive: true,
      },
    ],
    footer: {
      title: 'Bạn có câu hỏi về điều khoản sử dụng?',
      description:
        'Hãy liên hệ với CMS để được giải đáp chi tiết về các quy định và quyền lợi khi sử dụng dịch vụ.',
      email: 'support@your-domain.com',
    },
    seo: {
      title: 'Điều khoản sử dụng | CMS',
      description: 'Các điều khoản sử dụng website và dịch vụ của CMS.',
      keywords: 'điều khoản sử dụng, điều khoản dịch vụ, CMS',
      ogImageUrl: '',
    },
    sections: [
      {
        id: 'acceptance',
        title: '1. Chấp nhận điều khoản',
        summary: 'Phạm vi áp dụng và sự đồng thuận khi truy cập dịch vụ.',
        content: [
          'Khi truy cập website hoặc sử dụng bất kỳ sản phẩm, dịch vụ nào của CMS, bạn xác nhận rằng mình đã đọc, hiểu và đồng ý bị ràng buộc bởi các Điều khoản sử dụng này.',
          'Nếu bạn không đồng ý với bất kỳ phần nào của điều khoản, vui lòng ngừng truy cập và không sử dụng dịch vụ của chúng tôi.',
        ],
        displayOrder: 0,
        isActive: true,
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
        displayOrder: 1,
        isActive: true,
      },
      {
        id: 'account',
        title: '3. Tài khoản và bảo mật truy cập',
        summary: 'Trách nhiệm bảo vệ thông tin đăng nhập của người dùng.',
        content: [
          'Đối với các dịch vụ yêu cầu tài khoản, bạn có trách nhiệm bảo mật thông tin đăng nhập và chịu trách nhiệm cho mọi hoạt động phát sinh dưới tài khoản của mình.',
          'Vui lòng thông báo ngay cho CMS nếu bạn phát hiện hoặc nghi ngờ có hành vi truy cập trái phép vào tài khoản.',
        ],
        displayOrder: 2,
        isActive: true,
      },
      {
        id: 'ip',
        title: '4. Quyền sở hữu trí tuệ',
        summary: 'Quyền đối với nội dung, giao diện và tài sản số trên website.',
        content: [
          'Toàn bộ nội dung, thiết kế, mã nguồn, hình ảnh, logo và tài liệu hiển thị trên website thuộc quyền sở hữu của CMS hoặc được cấp phép sử dụng hợp pháp.',
          'Bạn không được sao chép, phân phối, chỉnh sửa hoặc khai thác thương mại bất kỳ nội dung nào khi chưa có sự đồng ý bằng văn bản từ CMS.',
        ],
        displayOrder: 3,
        isActive: true,
      },
      {
        id: 'third-party',
        title: '5. Liên kết đến bên thứ ba',
        summary: 'Các trang web hoặc dịch vụ bên ngoài không thuộc quyền kiểm soát của CMS.',
        content: [
          'Website có thể chứa liên kết dẫn đến website hoặc dịch vụ của bên thứ ba nhằm mục đích tham khảo hoặc hỗ trợ tiện ích.',
          'CMS không kiểm soát và không chịu trách nhiệm đối với nội dung, chính sách hoặc hoạt động của các bên thứ ba này.',
        ],
        displayOrder: 4,
        isActive: true,
      },
      {
        id: 'liability',
        title: '6. Giới hạn trách nhiệm',
        summary: 'Phạm vi miễn trừ và giới hạn trách nhiệm pháp lý của CMS.',
        content: [
          'CMS nỗ lực duy trì website hoạt động ổn định và thông tin chính xác, tuy nhiên không bảo đảm rằng dịch vụ sẽ hoàn toàn không bị gián đoạn hoặc không có sai sót kỹ thuật.',
          'Trong phạm vi pháp luật cho phép, CMS không chịu trách nhiệm cho các thiệt hại gián tiếp phát sinh từ việc bạn sử dụng hoặc không thể sử dụng dịch vụ.',
        ],
        displayOrder: 5,
        isActive: true,
      },
      {
        id: 'termination',
        title: '7. Tạm ngừng và chấm dứt truy cập',
        summary: 'Trường hợp CMS có quyền hạn chế quyền truy cập.',
        content: [
          'CMS có quyền tạm ngừng hoặc chấm dứt quyền truy cập của bạn đối với website hoặc dịch vụ mà không cần báo trước nếu phát hiện hành vi vi phạm các Điều khoản sử dụng này hoặc gây ảnh hưởng đến an toàn hệ thống.',
        ],
        displayOrder: 6,
        isActive: true,
      },
      {
        id: 'changes',
        title: '8. Thay đổi điều khoản',
        summary: 'Cập nhật điều khoản theo thời gian và hiệu lực áp dụng.',
        content: [
          'CMS có thể cập nhật, sửa đổi các Điều khoản sử dụng này để phù hợp với sự phát triển của dịch vụ và yêu cầu pháp lý.',
          'Phiên bản cập nhật sẽ được công bố tại trang này cùng ngày sửa đổi gần nhất. Việc bạn tiếp tục sử dụng dịch vụ đồng nghĩa với việc bạn chấp nhận các thay đổi đó.',
        ],
        displayOrder: 7,
        isActive: true,
      },
      {
        id: 'law',
        title: '9. Luật áp dụng và giải quyết tranh chấp',
        summary: 'Cơ sở pháp lý giải quyết các vấn đề phát sinh.',
        content: [
          'Các Điều khoản sử dụng này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.',
          'Mọi tranh chấp phát sinh sẽ được ưu tiên giải quyết thông qua thương lượng thiện chí. Trường hợp không đạt được thỏa thuận, tranh chấp sẽ được đưa ra cơ quan có thẩm quyền giải quyết theo quy định.',
        ],
        displayOrder: 8,
        isActive: true,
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
        displayOrder: 9,
        isActive: true,
      },
    ],
  },
};

export const LEGAL_DOCUMENT_META: Record<
  LegalDocumentKind,
  { label: string; description: string; clientPath: string }
> = {
  privacy: {
    label: 'Chính sách bảo mật',
    description: 'Quản lý nội dung Chính sách bảo mật hiển thị trên website.',
    clientPath: '/chinh-sach-bao-mat',
  },
  terms: {
    label: 'Điều khoản sử dụng',
    description: 'Quản lý nội dung Điều khoản sử dụng hiển thị trên website.',
    clientPath: '/dieu-khoan-su-dung',
  },
};
