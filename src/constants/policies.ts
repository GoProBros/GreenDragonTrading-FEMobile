/**
 * Policy content for Privacy Policy, Terms of Service, and Security Policy.
 * Each policy is structured as an array of sections with a title and bullet points / paragraphs.
 */

export type PolicyType = 'privacy' | 'terms' | 'security';

export interface PolicySection {
  heading: string;
  items: string[];
}

export interface PolicyContent {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: PolicySection[];
}

export const POLICIES: Record<PolicyType, PolicyContent> = {
  privacy: {
    title: 'Chính sách quyền riêng tư',
    lastUpdated: '01/04/2026',
    intro:
      'Ứng dụng KF Stock ("Ứng dụng", "chúng tôi") cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của người dùng theo quy định pháp luật Việt Nam và chính sách của Google Play.\nKhi sử dụng ứng dụng, bạn đồng ý với các điều khoản trong Chính sách này.',
    sections: [
      {
        heading: '1. Thông tin chúng tôi thu thập',
        items: [
          '1.1 Thông tin cá nhân (nếu có): Email (khi đăng ký hoặc liên hệ hỗ trợ)',
          '1.2 Dữ liệu thiết bị: Địa chỉ IP, loại thiết bị, hệ điều hành, ID thiết bị (nếu có)',
          '1.3 Dữ liệu sử dụng: Lịch sử sử dụng ứng dụng, hành vi tương tác (xem mã cổ phiếu, danh mục theo dõi)',
        ],
      },
      {
        heading: '2. Mục đích sử dụng dữ liệu',
        items: [
          'Cung cấp và vận hành dịch vụ',
          'Cải thiện trải nghiệm người dùng',
          'Phân tích hiệu năng và lỗi hệ thống',
          'Gửi thông báo quan trọng liên quan đến dịch vụ',
        ],
      },
      {
        heading: '3. Chia sẻ dữ liệu',
        items: [
          'Chúng tôi không bán dữ liệu cá nhân của người dùng.',
          'Nhà cung cấp dịch vụ (ví dụ: Firebase, hệ thống phân tích)',
          'Cơ quan nhà nước có thẩm quyền khi có yêu cầu pháp lý',
        ],
      },
      {
        heading: '4. Lưu trữ và bảo mật dữ liệu',
        items: [
          'Dữ liệu được lưu trữ trên hệ thống bảo mật cao',
          'Áp dụng mã hóa trong quá trình truyền tải (HTTPS)',
          'Giới hạn quyền truy cập nội bộ',
        ],
      },
      {
        heading: '5. Quyền của người dùng',
        items: [
          'Yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu',
          'Rút lại sự đồng ý xử lý dữ liệu',
          'Liên hệ để được hỗ trợ về quyền riêng tư',
        ],
      },
      {
        heading: '6. Trẻ em',
        items: [
          'Ứng dụng không hướng đến người dùng dưới 16 tuổi. Chúng tôi không cố ý thu thập dữ liệu từ trẻ em.',
        ],
      },
      {
        heading: '7. Thay đổi chính sách',
        items: [
          'Chính sách này có thể được cập nhật theo thời gian. Mọi thay đổi sẽ được công bố trên website hoặc trong ứng dụng.',
        ],
      },
      {
        heading: '8. Thông tin liên hệ',
        items: [
          'Email: greendragon.trading.team@gmail.com',
          'Website: https://kafi-stock.vercel.app',
        ],
      },
    ],
  },

  terms: {
    title: 'Điều khoản sử dụng',
    lastUpdated: '01/04/2026',
    intro:
      'Khi sử dụng ứng dụng KF Stock, bạn đồng ý tuân thủ các điều khoản dưới đây.',
    sections: [
      {
        heading: '1. Mô tả dịch vụ',
        items: [
          'KF Stock là ứng dụng cung cấp thông tin thị trường chứng khoán, dữ liệu tham khảo và công cụ hỗ trợ phân tích.',
        ],
      },
      {
        heading: '2. Tuyên bố miễn trừ trách nhiệm',
        items: [
          'Thông tin trong ứng dụng chỉ mang tính chất tham khảo',
          'Không được xem là lời khuyên đầu tư',
          'Người dùng tự chịu trách nhiệm cho mọi quyết định tài chính',
        ],
      },
      {
        heading: '3. Nghĩa vụ người dùng',
        items: [
          'Không sử dụng ứng dụng cho mục đích vi phạm pháp luật',
          'Không can thiệp, phá hoại hệ thống',
          'Không thu thập dữ liệu trái phép từ ứng dụng',
        ],
      },
      {
        heading: '4. Quyền của chúng tôi',
        items: [
          'Tạm ngừng hoặc chấm dứt tài khoản vi phạm',
          'Thay đổi nội dung, tính năng mà không cần báo trước',
          'Ngừng cung cấp dịch vụ trong trường hợp cần thiết',
        ],
      },
      {
        heading: '5. Sở hữu trí tuệ',
        items: [
          'Toàn bộ nội dung, dữ liệu, giao diện thuộc quyền sở hữu của KF Stock hoặc đối tác và được bảo vệ theo pháp luật.',
        ],
      },
      {
        heading: '6. Giới hạn trách nhiệm',
        items: [
          'Thiệt hại tài chính phát sinh từ việc sử dụng thông tin',
          'Gián đoạn dịch vụ ngoài tầm kiểm soát',
          'Lỗi từ bên thứ ba',
        ],
      },
      {
        heading: '7. Luật áp dụng',
        items: ['Điều khoản này được điều chỉnh theo pháp luật Việt Nam.'],
      },
      {
        heading: '8. Liên hệ',
        items: [
          'Email: greendragon.trading.team@gmail.com',
          'Website: https://kafi-stock.vercel.app',
        ],
      },
    ],
  },

  security: {
    title: 'Chính sách bảo mật hệ thống',
    lastUpdated: '01/04/2026',
    intro:
      'KF Stock áp dụng các biện pháp kỹ thuật và tổ chức để bảo vệ dữ liệu người dùng.',
    sections: [
      {
        heading: '1. Bảo mật truyền tải',
        items: ['Sử dụng HTTPS để mã hóa toàn bộ dữ liệu truyền tải'],
      },
      {
        heading: '2. Kiểm soát truy cập',
        items: [
          'Phân quyền nội bộ nghiêm ngặt',
          'Giới hạn truy cập dữ liệu nhạy cảm',
        ],
      },
      {
        heading: '3. Giám sát hệ thống',
        items: [
          'Theo dõi và phát hiện truy cập bất thường',
          'Ghi log hệ thống đầy đủ',
        ],
      },
      {
        heading: '4. Xử lý sự cố',
        items: [
          'Phát hiện và khắc phục nhanh chóng',
          'Thông báo cho người dùng nếu có rủi ro nghiêm trọng',
        ],
      },
      {
        heading: '5. Cập nhật bảo mật',
        items: ['Thường xuyên cập nhật hệ thống và vá lỗi bảo mật'],
      },
    ],
  },
};
