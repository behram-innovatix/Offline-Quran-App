/**
 * The history of the Quran: a short, mainstream overview for the Learn section.
 * This is historical background written for the app. It quotes no Quran text.
 */

export interface HistorySection {
  id: string;
  /** Approximate date label shown on the timeline. */
  when: { en: string; ar: string };
  title: { en: string; ar: string };
  body: { en: string; ar: string };
}

export const HISTORY: readonly HistorySection[] = [
  {
    id: 'revelation',
    when: { en: '610 CE', ar: '٦١٠ م' },
    title: { en: 'The revelation begins', ar: 'بدء نزول الوحي' },
    body: {
      en: 'The revelation began in the month of Ramadan, in the Cave of Hira on a mountain near Makkah, when the Prophet Muhammad ﷺ was about forty years old. The angel Jibril (Gabriel) brought the first verses. The Quran was not revealed all at once but gradually, in passages, as events and needs arose.',
      ar: 'بدأ نزول الوحي في شهر رمضان في غار حراء على جبلٍ قرب مكة، وكان النبي محمد ﷺ في نحو الأربعين من عمره، ونزل جبريل عليه السلام بأول الآيات. ولم ينزل القرآن جملة واحدة، بل نزل منجّمًا على حسب الوقائع والأحوال.',
    },
  },
  {
    id: 'twenty-three-years',
    when: { en: '610–632 CE', ar: '٦١٠–٦٣٢ م' },
    title: { en: 'About 23 years of revelation', ar: 'نحو ثلاثٍ وعشرين سنة من الوحي' },
    body: {
      en: 'Revelation continued for about 23 years: roughly 13 years in Makkah and 10 years in Madinah after the Hijrah (migration) in 622 CE. Surahs revealed before the Hijrah are called Meccan; those revealed after it are called Medinan. Meccan surahs often focus on faith, the oneness of God and the Hereafter, while Medinan surahs also address community life and law.',
      ar: 'استمر نزول الوحي نحو ثلاثٍ وعشرين سنة: قرابة ثلاث عشرة سنة في مكة وعشر سنين في المدينة بعد الهجرة سنة ٦٢٢م. وتسمى السور التي نزلت قبل الهجرة مكية، والتي نزلت بعدها مدنية. وتغلب على السور المكية موضوعات العقيدة والتوحيد واليوم الآخر، بينما تتناول المدنية كذلك أحكام المجتمع والتشريع.',
    },
  },
  {
    id: 'preservation',
    when: { en: "During the Prophet's life", ar: 'في حياة النبي ﷺ' },
    title: { en: 'Memorised and written down', ar: 'الحفظ في الصدور والكتابة' },
    body: {
      en: 'Many Companions memorised the Quran by heart, and scribes such as Zayd ibn Thabit wrote it down as it was revealed, on materials like parchment, palm stalks, flat stones and shoulder bones. Each Ramadan the Prophet ﷺ reviewed what had been revealed with Jibril, and twice in his final year.',
      ar: 'حفظ كثير من الصحابة القرآن في صدورهم، وكتبه كتّاب الوحي كزيد بن ثابت عند نزوله على الرقاع والعُسُب واللِّخاف والأكتاف. وكان النبي ﷺ يعارض جبريلَ بما نزل من القرآن كل رمضان، وعارضه مرتين في العام الأخير من حياته.',
    },
  },
  {
    id: 'abu-bakr',
    when: { en: 'c. 633 CE', ar: 'نحو ٦٣٣ م' },
    title: { en: 'First compilation under Abu Bakr', ar: 'الجمع الأول في عهد أبي بكر' },
    body: {
      en: "After the Battle of al-Yamamah, where many Companions who had memorised the Quran were killed, Umar ibn al-Khattab urged the caliph Abu Bakr to gather the Quran into one collection. Zayd ibn Thabit led the work, accepting a passage only when it was both memorised and found in writing. The resulting sheets (suhuf) were kept by Abu Bakr, then Umar, then Umar's daughter Hafsa.",
      ar: 'بعد معركة اليمامة التي استُشهد فيها كثير من حفّاظ القرآن، أشار عمر بن الخطاب على الخليفة أبي بكر بجمع القرآن في مصحف واحد، فتولّى ذلك زيد بن ثابت، ولم يكن يقبل شيئًا إلا إذا كان محفوظًا ومكتوبًا معًا. وحُفظت الصحف عند أبي بكر، ثم عند عمر، ثم عند حفصة بنت عمر.',
    },
  },
  {
    id: 'uthman',
    when: { en: 'c. 650 CE', ar: 'نحو ٦٥٠ م' },
    title: { en: 'Standard copies under Uthman', ar: 'نسخ المصاحف في عهد عثمان' },
    body: {
      en: "As Islam spread, differences in recitation appeared among new Muslims. The caliph Uthman ibn Affan had a committee led by Zayd ibn Thabit make copies from Hafsa's sheets and sent them to the major cities, keeping one in Madinah. The script of these copies, known as the Uthmanic script (rasm), is the basis of every printed Quran today, including the text in this app.",
      ar: 'لما اتسعت رقعة الإسلام ظهر اختلاف في القراءة بين الداخلين فيه، فأمر الخليفة عثمان بن عفان لجنةً برئاسة زيد بن ثابت بنسخ المصاحف من صحف حفصة، وأرسلها إلى الأمصار وأبقى مصحفًا في المدينة. ويُعرف رسم هذه المصاحف بالرسم العثماني، وهو أساس كل مصحف مطبوع اليوم، ومنه النص المعتمد في هذا التطبيق.',
    },
  },
  {
    id: 'dots',
    when: { en: '1st–2nd century AH', ar: 'القرنان الأول والثاني للهجرة' },
    title: { en: 'Dots and vowel marks', ar: 'النقط والشكل' },
    body: {
      en: "The earliest copies had no dots on letters and no vowel marks; readers relied on memorisation and oral teaching. To help new readers, vowel dots were added — traditionally credited to Abu al-Aswad al-Du'ali — then letter dots, and later al-Khalil ibn Ahmad al-Farahidi introduced the vowel signs used today (fathah, dammah, kasrah and others).",
      ar: 'كانت المصاحف الأولى خالية من نقط الحروف ومن علامات الحركات، وكان المعوَّل على الحفظ والتلقي. ثم أُضيف نقط الإعراب، وينسبه أكثر المؤرخين إلى أبي الأسود الدؤلي، ثم نقط الإعجام، ثم وضع الخليل بن أحمد الفراهيدي علامات الشكل المستعملة اليوم كالفتحة والضمة والكسرة.',
    },
  },
  {
    id: 'divisions',
    when: { en: 'Early centuries', ar: 'القرون الأولى' },
    title: { en: 'Juz, hizb and manzil', ar: 'الأجزاء والأحزاب والمنازل' },
    body: {
      en: 'To make regular recitation easier, the Quran was divided into 30 parts (juz), each juz into 2 hizb, and each hizb into quarters. It is also divided into 7 manzils for reading the whole Quran in a week. These divisions are for convenience; they are not part of the revealed text.',
      ar: 'تيسيرًا للتلاوة المنتظمة قُسِّم القرآن إلى ثلاثين جزءًا، وكل جزء إلى حزبين، وكل حزب إلى أرباع، كما قُسِّم إلى سبعة منازل لمن يختم في أسبوع. وهذه التقسيمات للتيسير وليست من نص الوحي.',
    },
  },
  {
    id: 'qiraat',
    when: { en: 'Transmitted by chains', ar: 'منقولة بالأسانيد' },
    title: { en: 'The readings (qira’at)', ar: 'القراءات' },
    body: {
      en: "The Quran has been transmitted in several authentic readings, each passed down through chains of teachers back to the Prophet ﷺ. Ten readings are widely recognised. Today the most widespread is the reading of 'Asim as transmitted by Hafs — the reading used in this app's text and recitations.",
      ar: 'نُقل القرآن بقراءات صحيحة متعددة، تتصل أسانيدها بالنبي ﷺ، والمشهور منها عشر قراءات. وأكثرها انتشارًا اليوم قراءة عاصم برواية حفص، وهي الرواية المعتمدة في نص هذا التطبيق وتلاواته.',
    },
  },
  {
    id: 'printing',
    when: { en: '16th century – today', ar: 'من القرن السادس عشر إلى اليوم' },
    title: { en: 'Printed copies', ar: 'المصحف المطبوع' },
    body: {
      en: 'Printed copies of the Quran appeared from the 16th century. In 1924 an edition printed in Cairo became a widely followed standard. In 1984 (1405 AH) the King Fahd Glorious Quran Printing Complex opened in Madinah; it has produced and distributed hundreds of millions of copies. Its Uthmanic Hafs text and font are the ones you read in this app.',
      ar: 'ظهرت طبعات المصحف منذ القرن السادس عشر الميلادي، وفي سنة ١٩٢٤م صدرت طبعة القاهرة التي صارت معيارًا متبعًا. وفي سنة ١٤٠٥هـ (١٩٨٤م) افتُتح مجمع الملك فهد لطباعة المصحف الشريف في المدينة المنورة، وقد طبع ووزّع مئات الملايين من النسخ، ونصّه وخطّه برواية حفص هما المعتمدان في هذا التطبيق.',
    },
  },
];

export interface HistoryQuestion {
  id: string;
  question: { en: string; ar: string };
  /** First option is the correct one; options are shuffled when shown. */
  options: readonly { en: string; ar: string }[];
  explanation: { en: string; ar: string };
}

export const HISTORY_QUESTIONS: readonly HistoryQuestion[] = [
  {
    id: 'cave',
    question: { en: 'In which cave did the revelation begin?', ar: 'في أي غار بدأ نزول الوحي؟' },
    options: [
      { en: 'Cave of Hira', ar: 'غار حراء' },
      { en: 'Cave of Thawr', ar: 'غار ثور' },
      { en: 'A cave near Uhud', ar: 'غار قرب أحد' },
      { en: 'A cave in Taif', ar: 'غار في الطائف' },
    ],
    explanation: {
      en: 'The first revelation came in the Cave of Hira, on a mountain near Makkah.',
      ar: 'نزل أول الوحي في غار حراء على جبل قرب مكة.',
    },
  },
  {
    id: 'month',
    question: { en: 'In which month did the revelation begin?', ar: 'في أي شهر بدأ نزول الوحي؟' },
    options: [
      { en: 'Ramadan', ar: 'رمضان' },
      { en: 'Muharram', ar: 'محرم' },
      { en: 'Rajab', ar: 'رجب' },
      { en: 'Shawwal', ar: 'شوال' },
    ],
    explanation: { en: 'The revelation began in Ramadan.', ar: 'بدأ نزول الوحي في شهر رمضان.' },
  },
  {
    id: 'years',
    question: {
      en: 'Over about how many years was the Quran revealed?',
      ar: 'في كم سنة تقريبًا نزل القرآن؟',
    },
    options: [
      { en: '23 years', ar: '٢٣ سنة' },
      { en: '10 years', ar: '١٠ سنوات' },
      { en: '40 years', ar: '٤٠ سنة' },
      { en: '5 years', ar: '٥ سنوات' },
    ],
    explanation: {
      en: 'About 23 years: roughly 13 in Makkah and 10 in Madinah.',
      ar: 'نحو ٢٣ سنة: قرابة ١٣ في مكة و١٠ في المدينة.',
    },
  },
  {
    id: 'first-compilation',
    question: {
      en: 'Under which caliph was the Quran first gathered into one collection?',
      ar: 'في عهد أي خليفة جُمع القرآن لأول مرة في مصحف واحد؟',
    },
    options: [
      { en: 'Abu Bakr', ar: 'أبو بكر' },
      { en: 'Uthman', ar: 'عثمان' },
      { en: 'Umar', ar: 'عمر' },
      { en: 'Ali', ar: 'علي' },
    ],
    explanation: {
      en: 'Abu Bakr ordered the first compilation after the Battle of al-Yamamah.',
      ar: 'أمر أبو بكر بالجمع الأول بعد معركة اليمامة.',
    },
  },
  {
    id: 'uthman-copies',
    question: {
      en: 'Which caliph sent standard copies of the Quran to the major cities?',
      ar: 'أي خليفة أرسل المصاحف إلى الأمصار؟',
    },
    options: [
      { en: 'Uthman ibn Affan', ar: 'عثمان بن عفان' },
      { en: 'Abu Bakr', ar: 'أبو بكر' },
      { en: 'Umar ibn al-Khattab', ar: 'عمر بن الخطاب' },
      { en: "Mu'awiyah", ar: 'معاوية' },
    ],
    explanation: {
      en: 'Uthman had copies made and sent to the major cities, keeping one in Madinah.',
      ar: 'أمر عثمان بنسخ المصاحف وإرسالها إلى الأمصار وأبقى مصحفًا في المدينة.',
    },
  },
  {
    id: 'zayd',
    question: {
      en: 'Which Companion led both compilations of the Quran?',
      ar: 'أي صحابي تولّى جمع القرآن في المرتين؟',
    },
    options: [
      { en: 'Zayd ibn Thabit', ar: 'زيد بن ثابت' },
      { en: 'Abu Hurayrah', ar: 'أبو هريرة' },
      { en: 'Bilal ibn Rabah', ar: 'بلال بن رباح' },
      { en: 'Salman al-Farisi', ar: 'سلمان الفارسي' },
    ],
    explanation: {
      en: 'Zayd ibn Thabit, a scribe of the revelation, led both the first compilation and the copying under Uthman.',
      ar: 'تولّى زيد بن ثابت، وهو من كتّاب الوحي، الجمعَ الأول ونسخ المصاحف في عهد عثمان.',
    },
  },
  {
    id: 'hafsa',
    question: {
      en: 'Who kept the compiled sheets (suhuf) after Umar?',
      ar: 'عند من حُفظت الصحف بعد عمر؟',
    },
    options: [
      { en: 'Hafsa bint Umar', ar: 'حفصة بنت عمر' },
      { en: "A'ishah", ar: 'عائشة' },
      { en: 'Fatimah', ar: 'فاطمة' },
      { en: 'Umm Salamah', ar: 'أم سلمة' },
    ],
    explanation: {
      en: "The sheets were kept by Abu Bakr, then Umar, then his daughter Hafsa — Uthman's copies were made from them.",
      ar: 'حُفظت الصحف عند أبي بكر ثم عمر ثم ابنته حفصة، ومنها نُسخت مصاحف عثمان.',
    },
  },
  {
    id: 'harakat',
    question: {
      en: 'Who developed the vowel signs (fathah, dammah, kasrah) used today?',
      ar: 'من وضع علامات الشكل المستعملة اليوم (الفتحة والضمة والكسرة)؟',
    },
    options: [
      { en: 'Al-Khalil ibn Ahmad al-Farahidi', ar: 'الخليل بن أحمد الفراهيدي' },
      { en: 'Sibawayh', ar: 'سيبويه' },
      { en: 'Al-Bukhari', ar: 'البخاري' },
      { en: 'Ibn Khaldun', ar: 'ابن خلدون' },
    ],
    explanation: {
      en: 'Al-Khalil ibn Ahmad al-Farahidi introduced the vowel signs that replaced the earlier vowel dots.',
      ar: 'وضع الخليل بن أحمد الفراهيدي علامات الشكل التي حلّت محل نقط الإعراب.',
    },
  },
  {
    id: 'hafs',
    question: {
      en: "Which reading (riwayah) does this app's text use?",
      ar: 'ما الرواية المعتمدة في نص هذا التطبيق؟',
    },
    options: [
      { en: "Hafs from 'Asim", ar: 'حفص عن عاصم' },
      { en: "Warsh from Nafi'", ar: 'ورش عن نافع' },
      { en: "Qalun from Nafi'", ar: 'قالون عن نافع' },
      { en: "Al-Duri from Abu 'Amr", ar: 'الدوري عن أبي عمرو' },
    ],
    explanation: {
      en: "The app uses the KFGQPC text in the reading of 'Asim as transmitted by Hafs, the most widespread today.",
      ar: 'يعتمد التطبيق نص مجمع الملك فهد برواية حفص عن عاصم، وهي الأكثر انتشارًا اليوم.',
    },
  },
  {
    id: 'complex',
    question: {
      en: 'In which city is the King Fahd Quran Printing Complex?',
      ar: 'في أي مدينة يقع مجمع الملك فهد لطباعة المصحف الشريف؟',
    },
    options: [
      { en: 'Madinah', ar: 'المدينة المنورة' },
      { en: 'Makkah', ar: 'مكة المكرمة' },
      { en: 'Riyadh', ar: 'الرياض' },
      { en: 'Cairo', ar: 'القاهرة' },
    ],
    explanation: {
      en: 'The Complex opened in Madinah in 1984 (1405 AH).',
      ar: 'افتُتح المجمع في المدينة المنورة سنة ١٤٠٥هـ (١٩٨٤م).',
    },
  },
  {
    id: 'hijrah',
    question: {
      en: 'Surahs revealed after the Hijrah are called…',
      ar: 'السور التي نزلت بعد الهجرة تسمى…',
    },
    options: [
      { en: 'Medinan', ar: 'مدنية' },
      { en: 'Meccan', ar: 'مكية' },
      { en: 'Hijazi', ar: 'حجازية' },
      { en: 'Muhkam', ar: 'محكمة' },
    ],
    explanation: {
      en: 'Surahs revealed after the migration to Madinah (622 CE) are Medinan.',
      ar: 'السور التي نزلت بعد الهجرة إلى المدينة (٦٢٢م) مدنية.',
    },
  },
];
