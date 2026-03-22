import { RoundCategory, Question } from './types';

export const QUESTIONS: Question[] = [
  // Reversed Words
  { id: 'r1', category: 'reversed_words', content: 'ر - ص - م', answer: 'مصر', points: 1 },
  { id: 'r2', category: 'reversed_words', content: 'ة - ر - هـ - ا - ق - ل - ا', answer: 'القاهرة', points: 1 },
  { id: 'r3', category: 'reversed_words', content: 'ي - ر - س - ن - ا - و - ر - م', answer: 'مروان سري', points: 2 },
  
  // General Knowledge
  { id: 'g1', category: 'general_knowledge', content: 'ما هي عاصمة فرنسا؟', answer: 'باريس', points: 1 },
  { id: 'g2', category: 'general_knowledge', content: 'من هو مكتشف الجاذبية؟', answer: 'نيوتن', points: 1 },
  { id: 'g3', category: 'general_knowledge', content: 'ما هو أطول نهر في العالم؟', answer: 'نهر النيل', points: 1 },
  
  // Movies
  { id: 'm1', category: 'movies', content: 'من صاحب جملة "يا واد يا مؤمن"؟', answer: 'طلعت زكريا (طباخ الريس)', points: 1 },
  { id: 'm2', category: 'movies', content: 'ما اسم شخصية أحمد حلمي في فيلم "كده رضا"؟', answer: 'رضا (البرنس، بيبو، سمسم)', points: 2 },
  { id: 'm3', category: 'movies', content: 'فيلم "الناظر" من بطولة من؟', answer: 'علاء ولي الدين', points: 1 },

  // Football
  { id: 'f1', category: 'football', content: 'من هو الهداف التاريخي لمنتخب مصر؟', answer: 'حسام حسن', points: 1 },
  { id: 'f2', category: 'football', content: 'في أي عام فازت مصر بأول بطولة أمم أفريقيا؟', answer: '1957', points: 1 },
  { id: 'f3', category: 'football', content: 'ما هو النادي الملقب بـ "الشياطين الحمر" في مصر؟', answer: 'النادي الأهلي', points: 1 },

  // Proverbs
  { id: 'p1', category: 'proverbs', content: 'كمل المثل: "اللي يتلسع من الشوربة..."', answer: 'ينفخ في الزبادي', points: 1 },
  { id: 'p2', category: 'proverbs', content: 'من قائل إفيه: "يا بوي.. يا بوي"؟', answer: 'محمد هنيدي (صعيدي في الجامعة الأمريكية)', points: 1 },
  { id: 'p3', category: 'proverbs', content: 'كمل المثل: "ديل الكلب..."', answer: 'عمره ما يتعدل', points: 1 },
];

export const CATEGORIES: { id: RoundCategory; name: string; description: string; color: string }[] = [
  { 
    id: 'general_knowledge', 
    name: 'معلومات عامة', 
    description: 'تاريخ، جغرافيا، علوم، اختراعات، دين، رياضيات، أدب، حيوان، طب',
    color: 'bg-green-600'
  },
  { 
    id: 'bus_complete', 
    name: 'أوتوبيس كومبليت', 
    description: 'ولد، بنت، حيوان، نبات، جماد، أكلة، دولة، مشهور',
    color: 'bg-yellow-600'
  },
  { 
    id: 'proverbs', 
    name: 'أمثال شعبية', 
    description: 'كمل المثل أو قول مين صاحب الإفيه',
    color: 'bg-purple-600'
  },
  { 
    id: 'movies', 
    name: 'أفلام ومسلسلات', 
    description: 'أسئلة عن الممثلين، الأفلام القديمة والحديثة، وقفشات السينما',
    color: 'bg-red-600'
  },
  { 
    id: 'football', 
    name: 'كرة قدم', 
    description: 'بطولات عالمية، أندية عربية، ولاعبين مشهورين',
    color: 'bg-emerald-700'
  },
  { 
    id: 'reversed_words', 
    name: 'كلمات معكوسة', 
    description: 'اقرأ الكلمة المكتوبة من اليسار لليمين بسرعة',
    color: 'bg-blue-600'
  },
  { 
    id: 'visuals', 
    name: 'تصنيف الصور', 
    description: 'علم دولة، شعار شركة، أو براند مشهور',
    color: 'bg-orange-600'
  },
];

export const SOUNDS = {
  pop: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
  whoosh: 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3',
  tick: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  slide: 'https://assets.mixkit.co/active_storage/sfx/2567/2567-preview.mp3',
  chips: 'https://assets.mixkit.co/active_storage/sfx/1103/1103-preview.mp3',
  cardFlip: 'https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3',
  shuffle: 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
  chime: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3',
  alert: 'https://assets.mixkit.co/active_storage/sfx/1003/1003-preview.mp3',
  buzzerLow: 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3',
  ticking: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  buzzerEnd: 'https://assets.mixkit.co/active_storage/sfx/951/951-preview.mp3',
  jackpot: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
};
