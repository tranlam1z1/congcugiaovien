/**
 * Kho câu nhận xét theo Thông tư 27/2020 (mức đạt được: Hoàn thành tốt / Hoàn thành /
 * Chưa hoàn thành; phẩm chất: Tốt / Đạt / Cần cố gắng).
 * {S}: chủ ngữ đầu câu ("Em", "Con", "An"); {s}: chủ ngữ giữa câu.
 */
export type Learning = 'htt' | 'ht' | 'cht';
export type Quality = 't' | 'd' | 'ccg';
export type Focus = 'chung' | 'toan' | 'tieng-viet' | 'tieng-anh';

type ByLevel<K extends string> = Record<K, readonly string[]>;

export const OPENING: ByLevel<Learning> = {
  htt: [
    '{S} chăm chỉ, tích cực phát biểu xây dựng bài.',
    '{S} tiếp thu bài nhanh, hoàn thành tốt các nhiệm vụ học tập.',
    '{S} học tập tự giác, ham học hỏi.',
    '{S} tập trung trong giờ học, làm bài đầy đủ và chính xác.',
  ],
  ht: [
    '{S} chăm chỉ, hoàn thành các nhiệm vụ học tập.',
    '{S} có cố gắng trong học tập, nắm được kiến thức cơ bản.',
    '{S} tiếp thu bài khá, hoàn thành các yêu cầu của bài học.',
    '{S} chịu khó học tập, làm đủ bài được giao.',
  ],
  cht: [
    '{S} đã có cố gắng nhưng còn chậm hoàn thành nhiệm vụ học tập.',
    '{S} tiếp thu bài còn chậm, cần thêm thời gian để nắm kiến thức cơ bản.',
    '{S} chưa tập trung trong giờ học, một số bài còn chưa hoàn thành.',
  ],
};

export const BODY: Record<Focus, ByLevel<Learning>> = {
  chung: {
    htt: [
      'Kỹ năng đọc, viết, tính toán tốt.',
      'Biết vận dụng kiến thức đã học vào thực tế.',
      'Trình bày bài sạch đẹp, cẩn thận.',
    ],
    ht: [
      'Đọc, viết, tính toán đạt yêu cầu.',
      'Trình bày bài tương đối cẩn thận.',
      'Làm được các bài tập cơ bản.',
    ],
    cht: [
      'Kỹ năng đọc, viết, tính toán còn hạn chế.',
      'Trình bày bài chưa cẩn thận.',
      'Còn lúng túng khi làm bài tập.',
    ],
  },
  toan: {
    htt: [
      'Tính toán nhanh, chính xác, biết giải bài toán có lời văn.',
      'Nắm vững các phép tính, vận dụng giải toán linh hoạt.',
      'Đặt tính và tính đúng, trình bày bài toán rõ ràng.',
    ],
    ht: [
      'Thực hiện được các phép tính cơ bản.',
      'Biết đặt tính và tính, đôi khi còn nhầm lẫn.',
      'Giải được bài toán đơn giản, cần cẩn thận hơn khi tính.',
    ],
    cht: [
      'Thực hiện phép tính còn chậm và hay nhầm lẫn.',
      'Còn lúng túng khi giải bài toán có lời văn.',
      'Đặt tính chưa thẳng cột, kết quả tính còn sai.',
    ],
  },
  'tieng-viet': {
    htt: [
      'Đọc to, rõ ràng, lưu loát; viết đúng chính tả, chữ đẹp.',
      'Hiểu nội dung bài đọc, viết câu và đoạn văn mạch lạc.',
      'Vốn từ phong phú, biết dùng từ đặt câu hay.',
    ],
    ht: [
      'Đọc tương đối trôi chảy, viết đúng mẫu chữ.',
      'Hiểu nội dung chính của bài đọc, viết được câu đơn giản.',
      'Viết khá đúng chính tả, chữ viết cần đều nét hơn.',
    ],
    cht: [
      'Đọc còn chậm, đánh vần chưa thành thạo.',
      'Viết còn sai chính tả, chữ viết chưa đúng mẫu.',
      'Còn khó khăn khi viết câu, đoạn văn.',
    ],
  },
  'tieng-anh': {
    htt: [
      'Phát âm chuẩn, nhớ nhiều từ vựng, mạnh dạn giao tiếp.',
      'Nghe hiểu tốt, sử dụng đúng các mẫu câu đã học.',
      'Đọc và viết từ vựng chính xác, tích cực luyện nói.',
    ],
    ht: [
      'Nhớ được từ vựng và mẫu câu cơ bản.',
      'Phát âm tương đối rõ, cần mạnh dạn giao tiếp hơn.',
      'Nghe hiểu được các câu đơn giản.',
    ],
    cht: [
      'Còn quên nhiều từ vựng, phát âm chưa rõ.',
      'Chưa mạnh dạn nói tiếng Anh.',
      'Còn khó khăn khi nghe và đọc câu đơn giản.',
    ],
  },
};

export const QUALITY: ByLevel<Quality> = {
  t: [
    '{S} lễ phép, đoàn kết, biết giúp đỡ bạn bè.',
    '{S} ngoan, trung thực, có trách nhiệm với việc được giao.',
    '{S} chăm làm, yêu thương bạn bè, kính trọng thầy cô.',
  ],
  d: [
    '{S} ngoan, biết vâng lời thầy cô.',
    '{S} hòa đồng với bạn bè, thực hiện đúng nội quy lớp.',
    '{S} lễ phép, có ý thức giữ gìn sách vở.',
  ],
  ccg: [
    '{S} cần chú ý giữ trật tự và thực hiện tốt nội quy lớp học.',
    '{S} cần hòa nhã hơn với bạn bè.',
    '{S} cần có trách nhiệm hơn với việc được giao.',
  ],
};

export const ADVICE: ByLevel<Learning> = {
  htt: [
    'Tiếp tục phát huy nhé!',
    'Cố gắng giữ vững kết quả này nhé!',
    'Hãy tiếp tục tìm tòi, học hỏi thêm nhé!',
  ],
  ht: [
    '{S} cố gắng hơn nữa để tiến bộ nhé!',
    'Chăm luyện tập thêm ở nhà để học tốt hơn nhé!',
    '{S} mạnh dạn phát biểu hơn trong giờ học nhé!',
  ],
  cht: [
    '{S} cần luyện tập thêm ở nhà, gia đình cùng kèm cặp để {s} tiến bộ.',
    'Cần tập trung hơn trong giờ học và hỏi thầy cô khi chưa hiểu.',
    'Cố gắng hoàn thành bài tập mỗi ngày để tiến bộ hơn nhé!',
  ],
};
