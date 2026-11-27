import * as THREE from './vendor/three.module.js';

const EMAIL = 'yassinbassem1980@gmail.com';

const projects = [
    { num: '01', title: 'Sara American Diploma', kind: 'Educational platform, web design & development', tools: 'React, TypeScript, Node.js, booking system', img: 'assets/photos/saraabdelwahab.net.png', url: 'https://saraabdelwahab.net', org: 'saraabdelwahab.net', desc: 'Educational platform: web design and development, with an integrated booking system.', kind_ar: 'منصة تعليمية، تصميم وتطوير موقع', tools_ar: 'React وTypeScript وNode.js مع نظام حجوزات', desc_ar: 'منصة تعليمية: تصميم وتطوير موقع مع نظام حجوزات متكامل.' },
    { num: '02', title: 'Bambino Store', kind: 'E-commerce store with QR ordering, Arabic RTL', tools: 'React, Node.js, Express, MongoDB', img: 'assets/photos/bambinoo.site.png', url: 'https://bambinoo.site', org: 'bambinoo.site', desc: 'E-commerce store with QR-code ordering and a fully Arabic, right-to-left storefront.', kind_ar: 'متجر إلكتروني بطلب عبر QR، عربي RTL', tools_ar: 'React وNode.js وExpress وMongoDB', desc_ar: 'متجر إلكتروني بنظام طلب عبر رمز QR وواجهة عربية كاملة من اليمين إلى اليسار.' },
    { num: '03', title: 'Bubbles Store', kind: 'E-commerce store with QR ordering, Arabic RTL', tools: 'React, Node.js, Express, MongoDB', img: 'assets/photos/bubbless.site.png', url: 'https://bubbless.site', org: 'bubbless.site', desc: 'E-commerce store with QR-code ordering and a fully Arabic, right-to-left storefront.', kind_ar: 'متجر إلكتروني بطلب عبر QR، عربي RTL', tools_ar: 'React وNode.js وExpress وMongoDB', desc_ar: 'متجر إلكتروني بنظام طلب عبر رمز QR وواجهة عربية كاملة من اليمين إلى اليسار.' },
    { num: '04', title: 'Baby Land', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, product-code search, cart & invoicing', img: 'assets/photos/babyland.site.png', url: 'https://babyland.site', org: 'babyland.site', desc: 'In-store ordering web app: scan a product QR code or search by code to build the cart and invoice, fully Arabic RTL.', kind_ar: 'تطبيق ويب للطلب داخل المحل عبر QR، عربي RTL', tools_ar: 'مسح QR وبحث بكود المنتج وسلة وفواتير', desc_ar: 'تطبيق طلب داخل المحل: امسح رمز QR الخاص بالمنتج أو ابحث بالكود لبناء السلة والفاتورة، عربي بالكامل RTL.' },
    { num: '05', title: 'Modern Kids', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, search by code or name, cart & invoicing', img: 'assets/photos/modernkids.store.png', url: 'https://modernkids.store', org: 'modernkids.store', desc: 'In-store ordering web app: QR scanning plus product search by code or name, with cart and invoicing, fully Arabic RTL.', kind_ar: 'تطبيق ويب للطلب داخل المحل عبر QR، عربي RTL', tools_ar: 'مسح QR وبحث بالكود أو الاسم وسلة وفواتير', desc_ar: 'تطبيق طلب داخل المحل: مسح QR مع بحث بالكود أو الاسم، مع سلة وفواتير، عربي بالكامل RTL.' },
    { num: '06', title: 'Bee Born', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, product-code search, cart & invoicing', img: 'assets/photos/beeborn.store.png', url: 'https://beeborn.store', org: 'beeborn.store', desc: 'In-store ordering web app: scan a product QR code or search by code to build the cart and invoice, fully Arabic RTL.', kind_ar: 'تطبيق ويب للطلب داخل المحل عبر QR، عربي RTL', tools_ar: 'مسح QR وبحث بكود المنتج وسلة وفواتير', desc_ar: 'تطبيق طلب داخل المحل: امسح رمز QR الخاص بالمنتج أو ابحث بالكود لبناء السلة والفاتورة، عربي بالكامل RTL.' },
    { num: '07', title: "DiDutti Kid's", kind: "Children's atelier, in-store QR ordering web app, Arabic RTL", tools: 'QR scanning, product-code search, cart & invoice notes', img: 'assets/photos/didutti.store.png', url: 'https://didutti.store', org: 'didutti.store', desc: "Children's atelier storefront (EST. 2026, Cairo): scan a product QR code or search by code to build the cart, attach notes to the invoice, fully Arabic RTL.", kind_ar: 'مشغل أطفال، تطبيق طلب داخل المحل عبر QR، عربي RTL', tools_ar: 'مسح QR وبحث بكود المنتج وسلة وملاحظات الفاتورة', desc_ar: 'واجهة مشغل أطفال (تأسس 2026، القاهرة): امسح رمز QR أو ابحث بالكود لبناء السلة مع ملاحظات على الفاتورة، عربي بالكامل RTL.' },
    { num: '08', title: 'Ember & Oak', kind: 'Concept: specialty coffee roastery, cinematic dark storefront', tools: 'Single-file HTML/CSS/JS, scroll reveals, floating beans, add-to-cart UI', img: 'assets/photos/demo-emberoak.png', url: 'https://yassin2580yb.github.io/demos/ember-oak/', org: 'Concept project', desc: 'Concept storefront for a small-batch coffee roastery: cinematic dark theme, ember glow, floating beans, roast cards with add-to-cart feedback and a brew guide. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: محمصة قهوة مختصة، واجهة سينمائية داكنة', tools_ar: 'ملف HTML/CSS/JS واحد، ظهور عند التمرير، حبوب عائمة، سلة شراء', desc_ar: 'واجهة مفاهيمية لمحمصة قهوة بدفعات صغيرة: ثيم داكن سينمائي، توهج جمر، حبوب عائمة، بطاقات تحميص مع إضافة للسلة ودليل تخمير. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '09', title: 'Pulse', kind: 'Concept: SaaS analytics landing, live dashboard hero', tools: 'Single-file HTML/CSS/JS, animated SVG charts, count-up stats', img: 'assets/photos/demo-pulse.png', url: 'https://yassin2580yb.github.io/demos/pulse/', org: 'Concept project', desc: 'Concept landing page for a real-time analytics product: glass pill nav, animated live chart with count-up stats, feature cards and pricing. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: صفحة هبوط SaaS للتحليلات مع لوحة حية', tools_ar: 'ملف واحد، رسوم SVG متحركة، عدّادات إحصائية', desc_ar: 'صفحة هبوط مفاهيمية لمنتج تحليلات فورية: شريط تنقل زجاجي، رسم بياني حي متحرك مع عدّادات، بطاقات مميزات وأسعار. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '10', title: 'Anbar (\u0639\u064e\u0646\u0628\u064e\u0631)', kind: 'Concept: Arabic RTL luxury perfume house, dark & gold', tools: 'Single-file HTML/CSS/JS, Amiri/Tajawal type, RTL marquee, CSS bottle', img: 'assets/photos/demo-anbar.png', url: 'https://yassin2580yb.github.io/demos/anbar/', org: 'Concept project', desc: 'Concept site for a luxury Arabic perfume house: fully RTL, dark and gold, Amiri display type, CSS-drawn bottle, scent cards and a notes pyramid with Arabic-Indic pricing. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: دار عطور عربية فاخرة RTL، أسود وذهبي', tools_ar: 'ملف واحد، خطا أميري وتجوال، شريط متحرك RTL، زجاجة CSS', desc_ar: 'موقع مفاهيمي لدار عطور عربية فاخرة: RTL بالكامل، أسود وذهبي، خط أميري للعناوين، زجاجة مرسومة بـCSS، بطاقات عطور وهرم نوتات بأسعار بالأرقام العربية. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي', title_ar: 'عَنبَر (Anbar)' },
    { num: '11', title: 'Sage & Stone', kind: 'Concept: farm-to-table restaurant, editorial cream & forest', tools: 'Single-file HTML/CSS/JS, Fraunces type, reservation builder, CSS plate illustration', img: 'assets/photos/demo-sagestone.png', url: 'https://yassin2580yb.github.io/demos/sage-stone/', org: 'Concept project', desc: 'Concept site for a farm-to-table restaurant: editorial cream and forest palette, arched hero illustration, seasonal menu with dotted leaders and an interactive reservation builder. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: مطعم مزرعة إلى المائدة، أسلوب تحريري كريمي وأخضر', tools_ar: 'ملف واحد، خط Fraunces، نموذج حجز تفاعلي، رسم طبق بـCSS', desc_ar: 'موقع مفاهيمي لمطعم مزرعة إلى المائدة: لوحة كريمية وخضراء، رسم مقوس في الواجهة، قائمة موسمية ونموذج حجز تفاعلي. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '12', title: 'Meridian Estates', kind: 'Concept: real-estate listings, modern slate & blue', tools: 'Single-file HTML/CSS/JS, search bar with filters, count-up stats, save-to-favorites', img: 'assets/photos/demo-meridian.png', url: 'https://yassin2580yb.github.io/demos/meridian/', org: 'Concept project', desc: 'Concept real-estate site: hero search with buy/rent and bedroom filters, animated stats, listing cards with favorite toggles and a skyline backdrop. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: عقارات، أسلوب عصري أردوازي وأزرق', tools_ar: 'ملف واحد، بحث بفلاتر، إحصائيات متحركة، حفظ بالمفضلة', desc_ar: 'موقع عقارات مفاهيمي: بحث بفلاتر شراء أو إيجار وعدد الغرف، إحصائيات متحركة، بطاقات عقارات مع مفضلة وخلفية أفق مدينة. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '13', title: 'Lumen Clinic', kind: 'Concept: clinic booking, mint & teal medical', tools: 'Single-file HTML/CSS/JS, appointment slot picker, doctor cards, service grid', img: 'assets/photos/demo-lumenclinic.png', url: 'https://yassin2580yb.github.io/demos/lumen-clinic/', org: 'Concept project', desc: 'Concept clinic site: appointment booking flow with service, day and time-slot pickers and a confirmation state, plus doctor and service cards in a calm mint palette. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: حجز عيادات، أسلوب طبي نعناعي هادئ', tools_ar: 'ملف واحد، منتقي مواعيد، بطاقات أطباء، شبكة خدمات', desc_ar: 'موقع عيادة مفاهيمي: رحلة حجز موعد كاملة (الخدمة واليوم والوقت) مع شاشة تأكيد، وبطاقات أطباء وخدمات بلوحة نعناعية هادئة. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '14', title: 'Wayfarer', kind: 'Concept: expedition travel, night-sky navy & coral', tools: 'Single-file HTML/CSS/JS, trip filters, CSS mountain scenes, itinerary timeline', img: 'assets/photos/demo-wayfarer.png', url: 'https://yassin2580yb.github.io/demos/wayfarer/', org: 'Concept project', desc: 'Concept site for a small-group expedition travel company: moonlit navy hero with layered CSS ridges, filterable trip cards, a day-by-day itinerary and seat-hold interactions. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: رحلات استكشافية، كحلي ليلي ومرجاني', tools_ar: 'ملف واحد، فلاتر رحلات، مشاهد جبال بـCSS، خط زمني للبرنامج', desc_ar: 'موقع مفاهيمي لشركة رحلات بمجموعات صغيرة: واجهة كحلية مقمّرة مع تلال CSS متراكبة، بطاقات رحلات قابلة للفلترة، برنامج يوم بيوم وأزرار حجز مقعد. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
    { num: '15', title: 'LOUD Studio', kind: 'Concept: brutalist creative agency, black & acid', tools: 'Single-file HTML/CSS/JS, outlined display type, tilted ticker, services accordion', img: 'assets/photos/demo-loudstudio.png', url: 'https://yassin2580yb.github.io/demos/loud-studio/', org: 'Concept project', desc: 'Concept site for a creative agency with a brutalist voice: giant solid and outlined type, an acid-yellow tilted ticker, hover-inverting project rows and a services accordion. Self-initiated design study, not client work.', kind_ar: 'مشروع مفاهيمي: وكالة إبداعية بروتاليست، أسود وأصفر حمضي', tools_ar: 'ملف واحد، عناوين ضخمة ومفرّغة، شريط مائل، أكورديون خدمات', desc_ar: 'موقع مفاهيمي لوكالة إبداعية بصوت بروتاليست: حروف ضخمة مصمتة ومفرّغة، شريط أصفر مائل، صفوف مشاريع تنقلب عند التحويم، وأكورديون خدمات. دراسة تصميم ذاتية، وليست عملاً لعميل.', org_ar: 'مشروع مفاهيمي' },
];

const stack = [
    { name: 'HTML5', logo: 'assets/logos/html5.png', size: 0.95, color: '#f06529', desc: 'Semantic markup that structures every page.', desc_ar: 'ترميز دلالي يبني هيكل كل صفحة.' },
    { name: 'CSS3', logo: 'assets/logos/css3.png', size: 0.85, color: '#2965f1', desc: 'Layouts, animations and the pretty parts.', desc_ar: 'التنسيقات والحركات وكل الأجزاء الجميلة.' },
    { name: 'JavaScript', logo: 'assets/logos/javascript.png', size: 1.1, color: '#f7df1e', desc: 'The language that makes pages come alive.', desc_ar: 'اللغة التي تجعل الصفحات تنبض بالحياة.' },
    { name: 'TypeScript', logo: 'assets/logos/typescript.png', size: 0.88, color: '#3178c6', desc: 'JavaScript with types and fewer surprises.', desc_ar: 'جافاسكريبت بأنواع بيانات ومفاجآت أقل.' },
    { name: 'React', logo: 'assets/logos/react.png', size: 1.2, color: '#61dafb', desc: 'Component-driven interfaces that scale.', desc_ar: 'واجهات مبنية بالمكوّنات وقابلة للتوسع.' },
    { name: 'Next.js', logo: 'assets/logos/nextjs.png', size: 0.92, color: '#e8e8e8', desc: 'React with routing, SSR and speed baked in.', desc_ar: 'رياكت مع توجيه وSSR وسرعة جاهزة.' },
    { name: 'Node.js', logo: 'assets/logos/nodejs.png', size: 1.15, color: '#8cc84b', desc: 'JavaScript on the server side.', desc_ar: 'جافاسكريبت على جهة الخادم.' },
    { name: 'Express', logo: 'assets/logos/express.png', size: 0.82, color: '#cbd5e1', desc: 'Minimal Node framework for clean APIs.', desc_ar: 'إطار Node بسيط لبناء APIs نظيفة.' },
    { name: 'PHP', logo: 'assets/logos/php.png', size: 1.0, color: '#8892bf', desc: 'The classic server-side workhorse.', desc_ar: 'المحرك الكلاسيكي لجهة الخادم.' },
    { name: 'Laravel', logo: 'assets/logos/laravel.png', size: 0.9, color: '#ff4a3d', desc: 'Elegant PHP framework for web apps.', desc_ar: 'إطار PHP أنيق لتطبيقات الويب.' },
    { name: 'MySQL', logo: 'assets/logos/mysql.png', size: 1.08, color: '#4f7ea8', desc: 'Relational database, battle-tested.', desc_ar: 'قاعدة بيانات علائقية مجربة وموثوقة.' },
    { name: 'MongoDB', logo: 'assets/logos/mongodb.png', size: 0.85, color: '#4faa41', desc: 'Flexible document database.', desc_ar: 'قاعدة بيانات مستندات مرنة.' },
    { name: 'Tailwind CSS', logo: 'assets/logos/tailwindcss.png', size: 0.97, color: '#38bdf8', desc: 'Utility-first styling, fast to build with.', desc_ar: 'تنسيق بالأدوات الجاهزة، سريع البناء.' },
    { name: 'Git', logo: 'assets/logos/git.png', size: 0.8, color: '#f05133', desc: 'Version control for everything.', desc_ar: 'إدارة نسخ لكل شيء.' },
    { name: 'WordPress', logo: 'assets/logos/wordpress.png', size: 1.03, color: '#3858e9', desc: 'The CMS that powers a third of the web.', desc_ar: 'نظام إدارة المحتوى الذي يشغّل ثلث الويب.' },
    { name: 'Python', logo: 'assets/logos/python.png', size: 0.93, color: '#4b8bbe', desc: 'Scripting, automation and more.', desc_ar: 'سكريبتات وأتمتة وأكثر.' },
];

const root = document.getElementById('root');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.add('pf-js');

/* test hook: ?ff fast-forwards all transitions/animations for screenshots */
const fastForward = new URLSearchParams(location.search).has('ff');
if (fastForward) {
    const st = document.createElement('style');
    st.textContent = `.pf-js [data-reveal]{opacity:1 !important;transform:none !important}
.pf-scene::after{display:none !important}
.pf-intro{display:none !important}
.pf-js .pf-name .pf-ch{opacity:1 !important;transform:none !important}
.pf-player{opacity:1 !important;transform:none !important;pointer-events:auto !important}
.pf-bar{display:none !important}
.pf-js .pf-timeline-line{transform:none !important}`;
    document.head.appendChild(st);
}

/* ---------- i18n: English / Arabic toggle ---------- */
const I18N = {
    en: {
        'doc-title': "Yassin Bassem - Full-Stack Developer Portfolio (Cinematic)",
        'doc-desc': 'Yassin Bassem is a full-stack developer building online stores, dashboards and custom web apps from first sketch to deployed link. Portfolio in six scenes.',
        i1: 'A Yassin Bassem Production', i2: 'a portfolio in six scenes', i3: 'click anywhere to skip',
        pt: 'Yassin Bassem - Portfolio', 'amb-on': 'AMBIENCE ON', 'amb-off': 'AMBIENCE OFF',
        nl1: 'who', nl2: 'work', nl3: 'contact',
        sn1: 'SCENE 01', sn2: 'SCENE 02', sn3: 'SCENE 03', sn4: 'SCENE 04', sn5: 'SCENE 05', sn6: 'FINAL SCENE',
        sl1: 'THE DEVELOPER', sl2: 'THE CRAFT', sl3: 'THE JOURNEY', sl4: 'SELECTED WORK', sl5: 'THE STACK', sl6: 'THE END',
        hello: "Hello! I'm", creative: 'A Creative', 'role-top': 'Full-Stack', roleWords: ['DEVELOPER', 'DESIGNER'],
        cue: 'scroll to play', outline: 'DEVELOPER',
        'wd-title': 'What I<br><span class="pf-grad-text">Do</span>',
        sk1h: 'Development', sk1p: 'Fast, clean websites and web apps, end to end. React and Next.js on the front, Node.js, Express, PHP and Laravel on the back, MySQL or MongoDB tying it all together.',
        sk2h: 'Design', sk2p: 'Started as a hobby and sneaked into my profession. Interfaces that feel smooth, look sharp and sell. If it lives on a screen, I can make it beautiful.',
        'car-title': 'My career<br><span class="pf-grad-text">&amp; experience</span>',
        'car-role': 'Freelance Full-Stack Developer', 'car-org': 'Mostaql & direct clients',
        'car-desc': 'Building online stores, dashboards and custom web apps for clients, from the first sketch to a deployed link.',
        'work-title': 'My Work', 'work-hint': 'keep scrolling or use the arrows - the reel moves sideways',
        'tools-label': 'Tools and features', visit: 'Visit the live site', 'prev-aria': 'Previous project', 'next-aria': 'Next project',
        'stack-title': 'My Digital <span class="pf-grad-text">Stack</span>',
        'stack-p': 'I focus on clean, maintainable code and interfaces people actually enjoy using.',
        'stack-note': '( tip: press any key - or poke a pad below )',
        'ct-title': "Let's Work<br><span class=\"pf-grad-text\">Together</span>",
        'c-l1': 'Email', 'c-l2': 'Phone / WhatsApp', 'c-l3': 'Based in', 'c-v3': 'Giza, Egypt - working with clients worldwide',
        'f-n': 'Your Name', 'f-e': 'Your Email', 'f-m': 'Your Message',
        'f-n-ph': "What's your name?", 'f-e-ph': "What's your email?", 'f-m-ph': 'What do you want to say?',
        'f-send': 'Send Message', 'f-note': 'Opens your mail app, addressed to yassinbassem1980@gmail.com. Your details stay yours.',
        'cr-big': 'THE END', 'cr-1': 'Directed, designed &amp; coded by <b>Yassin Bassem</b>',
        'cr-4': 'Made in Giza, Egypt - working with the world',
        'cr-5': 'For inquiries: <a href="mailto:yassinbassem1980@gmail.com">yassinbassem1980@gmail.com</a>',
        'cr-6': 'Phone / WhatsApp: <a href="tel:+201033110143">01033110143</a>',
        'cr-7': 'No pixels were harmed in the making of this portfolio.',
        'cr-8': '&copy; Yassin Bassem - Freelance Full-Stack Developer',
        foot: 'Yassin Bassem, full-stack developer. Available for freelance.',
    },
    ar: {
        'doc-title': 'ياسين باسم — مطوّر فل ستاك (بورتفوليو سينمائي)',
        'doc-desc': 'ياسين باسم، مطوّر فل ستاك يبني متاجر إلكترونية ولوحات تحكم وتطبيقات ويب مخصصة، من الفكرة الأولى حتى رابط يعمل. بورتفوليو في ستة مشاهد.',
        i1: 'إنتاج ياسين باسم', i2: 'بورتفوليو في ستة مشاهد', i3: 'اضغط في أي مكان للتخطّي',
        pt: 'ياسين باسم — البورتفوليو', 'amb-on': 'الأجواء: شغّالة', 'amb-off': 'الأجواء: مطفأة',
        nl1: 'من أنا', nl2: 'أعمالي', nl3: 'تواصل',
        sn1: 'المشهد 01', sn2: 'المشهد 02', sn3: 'المشهد 03', sn4: 'المشهد 04', sn5: 'المشهد 05', sn6: 'المشهد الأخير',
        sl1: 'المطوّر', sl2: 'الحِرفة', sl3: 'الرحلة', sl4: 'أعمال مختارة', sl5: 'عدّة الشغل', sl6: 'الختام',
        hello: 'أهلاً! أنا', creative: 'مبدع', 'role-top': 'فل ستاك', roleWords: ['مطوّر', 'مصمّم'],
        cue: 'مرّر للتشغيل', outline: 'مطوّر',
        'wd-title': 'ماذا<br><span class="pf-grad-text">أفعل</span>',
        sk1h: 'التطوير', sk1p: 'أبني مواقع وتطبيقات ويب سريعة ونظيفة من البداية للنهاية: React وNext.js في الواجهة الأمامية، وNode.js وExpress وPHP وLaravel في الخلفية، مع MySQL أو MongoDB تربط كل شيء معاً.',
        sk2h: 'التصميم', sk2p: 'بدأ كهواية ثم تسلل إلى مهنتي: واجهات سلسة الإحساس، أنيقة المظهر، وتبيع. إذا كان يظهر على شاشة، أستطيع أن أجعله جميلاً.',
        'car-title': 'مسيرتي<br><span class="pf-grad-text">وخبرتي</span>',
        'car-role': 'مطوّر فل ستاك مستقل', 'car-org': 'مستقل وعملاء مباشرون',
        'car-desc': 'أبني متاجر إلكترونية ولوحات تحكم وتطبيقات ويب مخصصة للعملاء، من الفكرة الأولى حتى رابط يعمل.',
        'work-title': 'أعمالي', 'work-hint': 'كمّل التمرير أو استخدم الأسهم، الشريط يتحرك بالعرض',
        'tools-label': 'الأدوات والمميزات', visit: 'زيارة الموقع المباشر', 'prev-aria': 'المشروع السابق', 'next-aria': 'المشروع التالي',
        'stack-title': 'عدّتي <span class="pf-grad-text">التقنية</span>',
        'stack-p': 'أركّز على كود نظيف قابل للصيانة وواجهات يستمتع الناس باستخدامها فعلاً.',
        'stack-note': '( تلميح: اضغط أي مفتاح، أو المس زرّاً من الأزرار )',
        'ct-title': 'لنعمل<br><span class="pf-grad-text">معاً</span>',
        'c-l1': 'البريد الإلكتروني', 'c-l2': 'الهاتف / واتساب', 'c-l3': 'المقر', 'c-v3': 'الجيزة، مصر، وأعمل مع عملاء حول العالم',
        'f-n': 'اسمك', 'f-e': 'بريدك الإلكتروني', 'f-m': 'رسالتك',
        'f-n-ph': 'ما اسمك؟', 'f-e-ph': 'ما بريدك الإلكتروني؟', 'f-m-ph': 'ماذا تريد أن تقول؟',
        'f-send': 'أرسل الرسالة', 'f-note': 'يفتح تطبيق البريد لديك موجّهاً إلى yassinbassem1980@gmail.com. بياناتك تبقى لك.',
        'cr-big': 'النهاية', 'cr-1': 'إخراج وتصميم وتطوير <b>ياسين باسم</b>',
        'cr-4': 'صُنع في الجيزة، مصر، والعمل مع العالم',
        'cr-5': 'للمراسلة: <a href="mailto:yassinbassem1980@gmail.com">yassinbassem1980@gmail.com</a>',
        'cr-6': 'الهاتف / واتساب: <a href="tel:+201033110143">01033110143</a>',
        'cr-7': 'لم تتأذَ أي بكسلات أثناء صناعة هذا البورتفوليو.',
        'cr-8': '© ياسين باسم — مطوّر فل ستاك مستقل',
        foot: 'ياسين باسم، مطوّر فل ستاك. متاح لأعمال الفريلانس.',
    },
};
const _langParam = new URLSearchParams(location.search).get('lang');
let curLang = _langParam || localStorage.getItem('pf-lang') || 'en';
if (!I18N[curLang]) curLang = 'en';
const T = (k) => I18N[curLang][k];
const pf = (o, f) => (curLang === 'ar' && o[f + '_ar']) || o[f];

const langBtn = document.getElementById('lang-toggle');
const workRow = document.getElementById('work-row');
const timeline = document.querySelector('.pf-timeline');

function applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = T(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = T(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = T(el.dataset.i18nPh); });
}

/* ---------- dynamic DOM: work cards + filmstrip timeline ---------- */
function renderWork() {
    workRow.innerHTML = '';
    projects.forEach((p, i) => {
        const wrap = document.createElement('div');
        wrap.className = 'pf-work-reveal';
        wrap.setAttribute('data-reveal', '');
        wrap.style.setProperty('--rd', `${(i % 3) * 0.12}s`);
        wrap.innerHTML = `
        <article class="pf-work-card">
            <img class="pf-work-img" src="${p.img}" alt="${pf(p, 'title')} website" loading="lazy">
            <div class="pf-work-meta">
                <span class="pf-work-num">${p.num}</span>
                <div class="pf-work-text">
                    <h3>${pf(p, 'title')}</h3>
                    <p class="pf-work-kind">${pf(p, 'kind')}</p>
                    <p class="pf-work-tools"><span>${T('tools-label')}</span>${pf(p, 'tools')}</p>
                    <a href="${p.url}" target="_blank" rel="noopener">${T('visit')}</a>
                </div>
            </div>
        </article>`;
        workRow.appendChild(wrap);
    });
    observeReveals(workRow);
}

function renderTimeline() {
    timeline.querySelectorAll('.pf-timeline-row').forEach((n) => n.remove());
    const careerRows = [
        { role: T('car-role'), org: T('car-org'), desc: T('car-desc') },
        ...projects.map((p) => ({ role: pf(p, 'title'), org: pf(p, 'org'), desc: pf(p, 'desc') })),
    ];
    careerRows.forEach((c, i) => {
        const row = document.createElement('div');
        row.className = 'pf-timeline-row';
        row.setAttribute('data-reveal', '');
        row.style.setProperty('--rd', `${0.15 + (i % 4) * 0.12}s`);
        const fr = String(i + 1).padStart(2, '0');
        row.innerHTML = `
        <span class="pf-timeline-frame">REEL A · <b>FR ${fr}</b></span>
        <div class="pf-timeline-role">
            <span class="pf-timeline-job">${c.role}</span>
            <span class="pf-timeline-org">${c.org}</span>
        </div>
        <div class="pf-timeline-node" aria-hidden="true"></div>
        <p class="pf-timeline-desc">${c.desc}</p>`;
        timeline.appendChild(row);
    });
    observeReveals(timeline);
}

function setName() {
    const name = document.querySelector('.pf-name');
    if (!name) return;
    if (curLang === 'ar') {
        name.innerHTML = 'ياسين<br>باسم';
        delete name.dataset.split;
    } else {
        name.innerHTML = 'YASSIN<br>BASSEM';
        delete name.dataset.split;
        splitName();
    }
}

function setLang(lang) {
    curLang = I18N[lang] ? lang : 'en';
    try { localStorage.setItem('pf-lang', curLang); } catch (e) { /* private mode */ }
    document.documentElement.lang = curLang;
    document.documentElement.dir = curLang === 'ar' ? 'rtl' : 'ltr';
    document.title = T('doc-title');
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', T('doc-desc'));
    applyStatic();
    setName();
    renderWork();
    renderTimeline();
    const amb = document.getElementById('ambience');
    if (amb) amb.textContent = ambOn ? T('amb-on') : T('amb-off');
    const pv = document.getElementById('work-prev');
    const nx = document.getElementById('work-next');
    if (pv) pv.setAttribute('aria-label', T('prev-aria'));
    if (nx) nx.setAttribute('aria-label', T('next-aria'));
    const rw = document.getElementById('role-word');
    if (rw) rw.textContent = I18N[curLang].roleWords[0];
    if (langBtn) {
        langBtn.classList.toggle('ar', curLang === 'ar');
        langBtn.querySelectorAll('.pf-lang-opt').forEach((o) =>
            o.classList.toggle('on', o.dataset.l === curLang));
    }
}

/* duplicate the credits roll so it loops seamlessly */
const roll = document.getElementById('credits-roll');
if (roll && !reduceMotion) roll.innerHTML += roll.innerHTML;

/* ---------- intro sequence ---------- */
const intro = document.getElementById('intro');
const introTimers = [];
let introDone = false;

function splitName() {
    const name = document.querySelector('.pf-name');
    if (!name || name.dataset.split) return;
    name.dataset.split = '1';
    const lines = name.innerHTML.split('<br>');
    name.innerHTML = lines.map((line) =>
        line.split('').map((ch, ci) =>
            `<span class="pf-ch" style="--cd:${(ci * 0.055).toFixed(3)}s">${ch}</span>`
        ).join('')
    ).join('<br>');
    // stagger the second line after the first
    const perLine = lines[0].length;
    name.querySelectorAll('.pf-ch').forEach((el, i) => {
        const line = i >= perLine ? 1 : 0;
        const idx = line ? i - perLine : i;
        el.style.setProperty('--cd', `${(line * 0.34 + idx * 0.055).toFixed(3)}s`);
    });
}

function endIntro() {
    if (introDone) return;
    introDone = true;
    introTimers.forEach(clearTimeout);
    intro.classList.add('pf-intro-out');
    document.body.classList.add('pf-play');
    setTimeout(() => { intro.style.display = 'none'; }, 1000);
}

function startIntro() {
    splitName();
    if (reduceMotion || fastForward) {
        intro.style.display = 'none';
        document.body.classList.add('pf-play');
        introDone = true;
        return;
    }
    document.body.classList.add('pf-letterbox');
    const c1 = intro.querySelector('.pf-intro-1');
    const c2 = intro.querySelector('.pf-intro-2');
    introTimers.push(setTimeout(() => c1.classList.add('pf-show'), 250));
    introTimers.push(setTimeout(() => c2.classList.add('pf-show'), 1750));
    introTimers.push(setTimeout(endIntro, 3350));
    ['click', 'wheel', 'touchstart', 'keydown'].forEach((ev) =>
        window.addEventListener(ev, endIntro, { once: true, passive: true })
    );
}
startIntro();

/* ---------- scroll reveals ---------- */
let revIo = null;
if ('IntersectionObserver' in window) {
    revIo = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            if (en.isIntersecting) {
                en.target.classList.add('pf-in');
                revIo.unobserve(en.target);
            }
        });
    }, { threshold: 0.12 });
}
function observeReveals(scope) {
    scope.querySelectorAll('[data-reveal]:not(.pf-in)').forEach((el) => {
        if (revIo) revIo.observe(el);
        else el.classList.add('pf-in');
    });
}
observeReveals(document);

/* scene fade-from-black veils */
const scenes = document.querySelectorAll('.pf-scene');
if ('IntersectionObserver' in window && !reduceMotion) {
    const sio = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            if (en.isIntersecting) { en.target.classList.add('pf-scene-in'); sio.unobserve(en.target); }
        });
    }, { threshold: 0.04 });
    scenes.forEach((s) => sio.observe(s));
} else {
    scenes.forEach((s) => s.classList.add('pf-scene-in'));
}

/* ---------- playback bar: progress, timecode, chapter ticks ---------- */
const fill = document.getElementById('player-fill');
const tc = document.getElementById('timecode');
const bar = document.getElementById('player-bar');
const RUNTIME = 180; // fake 3-minute runtime
const chapters = [];
scenes.forEach((s) => {
    if (s.dataset.chapter) chapters.push({ el: s, label: s.dataset.chapter });
});
const ticks = chapters.map((c) => {
    const t = document.createElement('span');
    t.className = 'pf-tick';
    t.innerHTML = `<i>${c.label}</i>`;
    bar.appendChild(t);
    return t;
});

/* ---------- pinned horizontal work reel ---------- */
const workSection = document.querySelector('.pf-work');
const workPin = document.getElementById('work-pin');
let pinMax = 0;
let pinEnabled = false;

function layoutPin() {
    pinEnabled = window.innerWidth >= 1024 && !reduceMotion;
    if (!pinEnabled) {
        workSection.classList.add('pf-pin-off');
        workSection.style.height = '';
        workRow.style.transform = '';
        return;
    }
    workSection.classList.remove('pf-pin-off');
    workRow.style.transform = '';
    const overflow = workRow.scrollWidth - workRow.parentElement.clientWidth;
    pinMax = Math.max(overflow, 0);
    workSection.style.height = `${workPin.offsetHeight + pinMax}px`;
}

/* ---------- unified scroll handler ---------- */
let ticking = false;
function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        ticking = false;
        const doc = document.documentElement;
        const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
        const p = Math.min(Math.max(window.scrollY / max, 0), 1);
        fill.style.transform = `scaleX(${p.toFixed(4)})`;

        const secs = Math.round(p * RUNTIME);
        const mm = String(Math.floor(secs / 60)).padStart(2, '0');
        const ss = String(secs % 60).padStart(2, '0');
        tc.textContent = `${mm}:${ss} / 03:00`;

        const vhMid = window.scrollY + window.innerHeight * 0.5;
        chapters.forEach((c, i) => {
            const top = c.el.offsetTop;
            ticks[i].style.left = `${(top / doc.scrollHeight) * 100}%`;
            ticks[i].classList.toggle('pf-tick-on', vhMid >= top);
        });

        if (pinEnabled && pinMax > 0) {
            const start = workSection.offsetTop;
            const range = workSection.offsetHeight - window.innerHeight;
            const wp = Math.min(Math.max((window.scrollY - start) / Math.max(range, 1), 0), 1);
            workRow.style.transform = `translateX(${(-wp * pinMax).toFixed(1)}px)`;
        }
    });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { layoutPin(); onScroll(); }, { passive: true });
layoutPin();
onScroll();
// images change scrollWidth once loaded
window.addEventListener('load', () => { layoutPin(); onScroll(); });

/* ---------- ambience (WebAudio pad, user toggled) ---------- */
const ambBtn = document.getElementById('ambience');
let actx = null, ambMaster = null, ambNodes = null, ambOn = false;

function buildPad() {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const master = actx.createGain();
    master.gain.value = 0;
    const filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    filter.connect(master);
    master.connect(actx.destination);

    const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
    const o2 = actx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 164.81; o2.detune.value = 5;
    const o3 = actx.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 55;
    const g3 = actx.createGain(); g3.gain.value = 0.4;
    o1.connect(filter); o2.connect(filter); o3.connect(g3); g3.connect(filter);

    const lfo = actx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
    const lfoGain = actx.createGain(); lfoGain.gain.value = 160;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);

    [o1, o2, o3, lfo].forEach((o) => o.start());
    return { master, oscs: [o1, o2, o3, lfo] };
}

ambBtn.addEventListener('click', async () => {
    if (!ambNodes) { ambNodes = buildPad(); ambMaster = ambNodes.master; }
    await actx.resume();
    const t = actx.currentTime;
    ambMaster.gain.cancelScheduledValues(t);
    if (ambOn) {
        ambMaster.gain.setValueAtTime(ambMaster.gain.value, t);
        ambMaster.gain.linearRampToValueAtTime(0, t + 0.8);
    } else {
        ambMaster.gain.setValueAtTime(ambMaster.gain.value, t);
        ambMaster.gain.linearRampToValueAtTime(0.055, t + 1.6);
    }
    ambOn = !ambOn;
    ambBtn.textContent = ambOn ? T('amb-on') : T('amb-off');
    ambBtn.setAttribute('aria-pressed', String(ambOn));
});

/* ---------- mouse parallax + card tilt ---------- */
let tx = 0, ty = 0, mx = 0, my = 0;
window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

document.querySelectorAll('.pf-work-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg) translateY(-5px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

/* ---------- three.js scene A: interactive keycap keyboard ---------- */
function makeRenderer(canvasEl) {
    try {
        return new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
    } catch (e) {
        return null;
    }
}

const catEl = document.getElementById('bongo-cat');
const tipEl = document.getElementById('key-tip');
let tipTimer = null;
let audioCtx = null;

function thock(i) {
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const t0 = audioCtx.currentTime;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(150 + (i % 8) * 26, t0);
        o.frequency.exponentialRampToValueAtTime(68, t0 + 0.09);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.085, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0);
        o.stop(t0 + 0.11);
    } catch (e) { /* audio is a garnish, never a blocker */ }
}

function showTip(i) {
    if (!tipEl) return;
    document.getElementById('key-tip-name').textContent = stack[i].name;
    document.getElementById('key-tip-desc').textContent = stack[i][curLang === 'ar' && stack[i].desc_ar ? 'desc_ar' : 'desc'];
    tipEl.classList.add('on');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tipEl.classList.remove('on'), 2400);
}

function catBop() {
    if (catEl) catEl.classList.toggle('pf-cat-alt');
}

const kbCanvas = document.getElementById('stack-canvas');
const kbRenderer = makeRenderer(kbCanvas);
let pressCap = () => {};

if (kbRenderer) {
    const wrap = kbCanvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
    camera.position.set(0, 5.7, 6.5);
    camera.lookAt(0, 0.35, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(3.5, 8, 5);
    const rimLight = new THREE.DirectionalLight(0xc084fc, 0.8);
    rimLight.position.set(-6, 3, -4);
    const fillLight = new THREE.DirectionalLight(0x67e8f9, 0.35);
    fillLight.position.set(5, 2, -6);
    scene.add(keyLight, rimLight, fillLight);

    const board = new THREE.Group();
    scene.add(board);
    const base = new THREE.Mesh(
        new THREE.BoxGeometry(7.15, 0.36, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x14141b, roughness: 0.45, metalness: 0.25 })
    );
    base.position.y = -0.26;
    board.add(base);

    // chunky rounded keycap: rounded-square shape extruded with a bevel
    const capGeo = (() => {
        const s = 0.47, r = 0.14;
        const sh = new THREE.Shape();
        sh.moveTo(-s + r, -s);
        sh.lineTo(s - r, -s); sh.absarc(s - r, -s + r, r, -Math.PI / 2, 0, false);
        sh.lineTo(s, s - r); sh.absarc(s - r, s - r, r, 0, Math.PI / 2, false);
        sh.lineTo(-s + r, s); sh.absarc(-s + r, s - r, r, Math.PI / 2, Math.PI, false);
        sh.lineTo(-s, -s + r); sh.absarc(-s + r, -s + r, r, Math.PI, Math.PI * 1.5, false);
        const g = new THREE.ExtrudeGeometry(sh, {
            depth: 0.3, bevelEnabled: true,
            bevelThickness: 0.1, bevelSize: 0.05, bevelSegments: 2, curveSegments: 5,
        });
        g.rotateX(-Math.PI / 2);
        return g;
    })();

    const loader = new THREE.TextureLoader();
    const rows = [5, 6, 5];
    const step = 1.13;
    const caps = [];
    const capMeshes = [];
    let idx = 0;
    rows.forEach((n, row) => {
        for (let c = 0; c < n && idx < stack.length; c++, idx++) {
            const t = stack[idx];
            const col = new THREE.Color(t.color);
            const mat = new THREE.MeshStandardMaterial({
                color: col, roughness: 0.32, metalness: 0.08,
                emissive: col, emissiveIntensity: 0,
            });
            const m = new THREE.Mesh(capGeo, mat);
            m.position.set((c - (n - 1) / 2) * step, 0, (row - 1) * step);
            m.rotation.y = (Math.random() - 0.5) * 0.05;
            m.userData.i = idx;
            board.add(m);
            const tex = loader.load(t.logo);
            tex.colorSpace = THREE.SRGBColorSpace;
            const decal = new THREE.Mesh(
                new THREE.PlaneGeometry(0.62, 0.62),
                new THREE.MeshBasicMaterial({ map: tex, transparent: true })
            );
            decal.rotation.x = -Math.PI / 2;
            decal.position.y = 0.405;
            m.add(decal);
            caps.push({ mesh: m, mat, press: 0 });
            capMeshes.push(m);
        }
    });

    pressCap = (i) => {
        const c = caps[i % caps.length];
        if (!c) return;
        c.press = 1;
        thock(i);
        catBop();
        showTip(i);
    };

    const ray = new THREE.Raycaster();
    const pv = new THREE.Vector2();
    kbCanvas.addEventListener('pointerdown', (e) => {
        const rect = kbCanvas.getBoundingClientRect();
        pv.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pv.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(pv, camera);
        const hit = ray.intersectObjects(capMeshes, false)[0];
        if (hit) pressCap(hit.object.userData.i);
    });

    const kbResize = () => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight || 360;
        kbRenderer.setSize(w, h, false);
        kbRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        camera.aspect = w / h;
        if (w < 640) camera.position.set(0, 7.6, 8.2);
        else if (w < 900) camera.position.set(0, 6.6, 7.3);
        else camera.position.set(0, 5.7, 6.5);
        camera.lookAt(0, 0.35, 0);
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', kbResize, { passive: true });
    kbResize();

    const kbClock = new THREE.Clock();
    let kbVisible = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { kbVisible = en[0].isIntersecting; }, { threshold: 0.02 }).observe(kbCanvas);
    }

    const kbAnimate = () => {
        requestAnimationFrame(kbAnimate);
        const dt = Math.min(kbClock.getDelta(), 0.05);
        const t = kbClock.elapsedTime;

        // shared mouse smoothing lives here (balls + orb reuse mx/my)
        mx += (tx - mx) * 0.075;
        my += (ty - my) * 0.075;
        root.style.setProperty('--mx', mx.toFixed(4));
        root.style.setProperty('--my', my.toFixed(4));

        if (!kbVisible) return;

        board.rotation.y += ((mx * 0.16) - board.rotation.y) * 0.05;
        board.rotation.x += ((-my * 0.07 + Math.sin(t * 0.5) * 0.02) - board.rotation.x) * 0.05;
        board.position.y = Math.sin(t * 0.8) * 0.07;

        caps.forEach((c) => {
            if (c.press > 0.001) {
                c.press += (0 - c.press) * Math.min(dt * 7.5, 1);
                c.mesh.position.y = -c.press * 0.17;
                c.mat.emissiveIntensity = c.press * 0.5;
            }
        });

        kbRenderer.render(scene, camera);
    };
    kbAnimate();
}

/* physical keyboard: any letter/digit/space presses a cap while the stack section is on screen */
window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (document.activeElement || {}).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const sec = document.querySelector('.pf-stack');
    if (!sec) return;
    const r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    let i = -1;
    if (/^[a-z]$/i.test(e.key)) i = e.key.toLowerCase().charCodeAt(0) - 97;
    else if (/^[0-9]$/.test(e.key)) i = 10 + (Number(e.key) % 6);
    else if (e.key === ' ' || e.key === 'Enter') { i = Math.floor(Math.random() * stack.length); e.preventDefault(); }
    if (i >= 0) pressCap(i % stack.length);
});

/* ---------- three.js scene B: floating physics balls ---------- */
const ballsCanvas = document.getElementById('balls-canvas');
const renderer = makeRenderer(ballsCanvas);
if (!renderer && !kbRenderer) document.body.classList.add('pf-no-webgl');

if (renderer) {
    const wrap = ballsCanvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 2, 0.1, 100);
    camera.position.set(0, 0, 13);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 6, 8);
    const rim = new THREE.DirectionalLight(0xc084fc, 0.9);
    rim.position.set(-6, -3, 4);
    scene.add(ambient, key, rim);

    const group = new THREE.Group();
    scene.add(group);

    const loader = new THREE.TextureLoader();
    const balls = [];
    const cols = 8;
    stack.forEach((t, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const r = t.size * (0.55 + (i % 3) * 0.12);
        const geo = new THREE.SphereGeometry(r, 48, 48);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xf3f4f6, roughness: 0.28, metalness: 0.05,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const spread = 7.0;
        const bx = -spread / 2 + (spread / (cols - 1)) * col + (Math.random() - 0.5) * 0.9;
        const by = (row === 0 ? 1 : -1) * (0.9 + Math.random() * 0.35) + (Math.random() - 0.5) * 0.5;
        const bz = (Math.random() - 0.5) * 1.8;
        mesh.position.set(bx, by, bz);
        group.add(mesh);

        // logo decal: sprite always facing camera, depthTest off so it draws on the ball
        const tex = loader.load(t.logo);
        tex.colorSpace = THREE.SRGBColorSpace;
        const smat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
        const sprite = new THREE.Sprite(smat);
        sprite.scale.set(r * 0.95, r * 0.95, 1);
        sprite.renderOrder = 10;
        mesh.add(sprite);

        balls.push({
            mesh, r,
            base: new THREE.Vector3(bx, by, bz),
            vel: new THREE.Vector3(),
            phase: Math.random() * Math.PI * 2,
            speed: 0.7 + Math.random() * 0.7,
            amp: 0.34 + Math.random() * 0.3,
            spin: (Math.random() - 0.5) * 0.5,
        });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    const mouseWorld = new THREE.Vector3(999, 999, 0);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let hover = false;

    const setPointer = (cx, cy) => {
        const rect = ballsCanvas.getBoundingClientRect();
        pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
        hover = true;
    };
    ballsCanvas.addEventListener('mousemove', (e) => setPointer(e.clientX, e.clientY), { passive: true });
    ballsCanvas.addEventListener('touchmove', (e) => {
        if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    ballsCanvas.addEventListener('mouseleave', () => { hover = false; });
    ballsCanvas.addEventListener('click', () => {
        balls.forEach((b) => {
            const d = b.mesh.position.distanceTo(mouseWorld);
            if (d < 4) {
                const dir = b.mesh.position.clone().sub(mouseWorld).normalize();
                b.vel.addScaledVector(dir, (4 - d) * 0.9);
                b.vel.y += 0.6;
            }
        });
    });

    const resize = () => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight || 300;
        renderer.setSize(w, h, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        camera.aspect = w / h;
        // shrink the spread on narrow screens by pulling the camera back
        camera.position.z = w < 640 ? 14.5 : w < 900 ? 13 : 11;
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    const clock = new THREE.Clock();
    let visible = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.02 }).observe(ballsCanvas);
    }

    const animate = () => {
        requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        if (!kbRenderer) {
            mx += (tx - mx) * 0.075;
            my += (ty - my) * 0.075;
            root.style.setProperty('--mx', mx.toFixed(4));
            root.style.setProperty('--my', my.toFixed(4));
        }

        if (!visible) return;

        if (hover) {
            raycaster.setFromCamera(pointer, camera);
            raycaster.ray.intersectPlane(plane, mouseWorld);
        }

        group.rotation.y += ((hover ? pointer.x * 0.22 : mx * 0.14) - group.rotation.y) * 0.05;
        group.rotation.x += ((hover ? -pointer.y * 0.1 : -my * 0.06) - group.rotation.x) * 0.05;

        balls.forEach((b) => {
            // buoyant float
            const fy = Math.sin(t * b.speed + b.phase) * b.amp;
            const fx = Math.cos(t * b.speed * 0.6 + b.phase * 1.3) * b.amp * 0.4;
            const target = new THREE.Vector3(b.base.x + fx, b.base.y + fy, b.base.z);
            // spring back to float position
            b.vel.addScaledVector(target.clone().sub(b.mesh.position), 2.2 * dt);
            // mouse repulsion
            if (hover) {
                const d = b.mesh.position.distanceTo(mouseWorld);
                if (d < 2.6) {
                    const dir = b.mesh.position.clone().sub(mouseWorld).normalize();
                    b.vel.addScaledVector(dir, (2.6 - d) * 6.5 * dt);
                }
            }
            b.vel.multiplyScalar(0.92);
            b.mesh.position.addScaledVector(b.vel, dt * 8);
            b.mesh.rotation.y += b.spin * dt;
            b.mesh.rotation.z += b.spin * 0.6 * dt;
        });

        renderer.render(scene, camera);
    };
    animate();
} else if (!kbRenderer) {
    // CSS fallback grid of logos (no WebGL at all)
    const fb = document.getElementById('balls-fallback');
    stack.forEach((t, i) => {
        const par = document.createElement('div');
        par.className = 'pf-ball-par';
        par.innerHTML = `<div class="pf-ball" style="width:${60 + (i % 5) * 8}px;height:${60 + (i % 5) * 8}px;animation-delay:${(i % 7) * 0.45}s"><img src="${t.logo}" alt="${t.name}"></div>`;
        fb.appendChild(par);
    });
    // keep mouse-parallax vars alive without WebGL
    const tick = () => {
        mx += (tx - mx) * 0.075;
        my += (ty - my) * 0.075;
        root.style.setProperty('--mx', mx.toFixed(4));
        root.style.setProperty('--my', my.toFixed(4));
        requestAnimationFrame(tick);
    };
    tick();
}

/* ---------- three.js scene C: contact ribbon orb ---------- */
const orbCanvas = document.getElementById('orb-canvas');
const orbRenderer = orbCanvas ? makeRenderer(orbCanvas) : null;
if (orbRenderer) {
    const wrap = orbCanvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
    camera.position.set(0, 0, 4.9);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const l1 = new THREE.DirectionalLight(0xffffff, 1.5);
    l1.position.set(4, 6, 8);
    const l2 = new THREE.DirectionalLight(0xf0abfc, 1.0);
    l2.position.set(-5, -3, 6);
    const l3 = new THREE.DirectionalLight(0x67e8f9, 0.7);
    l3.position.set(0, 5, -6);
    scene.add(l1, l2, l3);

    const orb = new THREE.Group();
    scene.add(orb);
    // glossy dark core
    orb.add(new THREE.Mesh(
        new THREE.SphereGeometry(1.04, 48, 48),
        new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.12, metalness: 0.85 })
    ));
    const palette = [0xf9a8d4, 0xa5b4fc, 0x67e8f9, 0xfda4af, 0xfcd34d, 0x86efac, 0xf0abfc];
    const N = 13;
    for (let i = 0; i < N; i++) {
        const g = new THREE.TorusGeometry(1.34, 0.05, 14, 110);
        const m = new THREE.MeshStandardMaterial({
            color: palette[i % palette.length], roughness: 0.16, metalness: 0.35,
        });
        const mesh = new THREE.Mesh(g, m);
        const a = (i / N) * Math.PI;
        mesh.rotation.set(a, a * 1.7, a * 0.6);
        orb.add(mesh);
    }

    const orbResize = () => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight || 300;
        orbRenderer.setSize(w, h, false);
        orbRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', orbResize, { passive: true });
    orbResize();

    const orbClock = new THREE.Clock();
    let orbVisible = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { orbVisible = en[0].isIntersecting; }, { threshold: 0.02 }).observe(orbCanvas);
    }
    const orbAnimate = () => {
        requestAnimationFrame(orbAnimate);
        if (!orbVisible) return;
        const dt = Math.min(orbClock.getDelta(), 0.05);
        if (!reduceMotion) {
            orb.rotation.y += dt * 0.3;
            orb.rotation.x += ((my * 0.4) - orb.rotation.x) * 0.045;
            orb.rotation.z += ((mx * 0.22) - orb.rotation.z) * 0.045;
        }
        orbRenderer.render(scene, camera);
    };
    orbAnimate();
}

/* ---------- tech chips card ---------- */
const chips = document.getElementById('stack-chips');
if (chips) {
    stack.forEach((t) => {
        const s = document.createElement('span');
        s.className = 'pf-chip';
        const img = document.createElement('img');
        img.src = t.logo;
        img.alt = '';
        s.appendChild(img);
        s.appendChild(document.createTextNode(t.name));
        chips.appendChild(s);
    });
}

/* ---------- hero role flip: DEVELOPER <-> DESIGNER ---------- */
const roleWord = document.getElementById('role-word');
if (roleWord && !reduceMotion) {
    let wi = 0;
    setInterval(() => {
        const words = I18N[curLang].roleWords;
        roleWord.classList.remove('pf-w-in');
        roleWord.classList.add('pf-w-out');
        setTimeout(() => {
            wi = (wi + 1) % words.length;
            roleWord.textContent = words[wi];
            roleWord.classList.remove('pf-w-out');
            roleWord.classList.add('pf-w-in');
        }, 300);
    }, 2600);
}

/* ---------- work reel arrows ---------- */
const prevBtn = document.getElementById('work-prev');
const nextBtn = document.getElementById('work-next');
function reelStep(dir) {
    const cards = workRow.children.length || 1;
    if (pinEnabled && pinMax > 0) {
        const start = workSection.offsetTop;
        const range = Math.max(workSection.offsetHeight - window.innerHeight, 1);
        const wp = Math.min(Math.max((window.scrollY - start) / range, 0), 1);
        const stepP = 1 / Math.max(cards - 1, 1);
        const target = Math.min(Math.max(wp + dir * stepP, 0), 1);
        window.scrollTo({ top: start + target * range, behavior: 'smooth' });
    } else {
        const card = workRow.querySelector('.pf-work-reveal');
        const cw = card ? card.getBoundingClientRect().width + 18 : 320;
        workRow.scrollBy({ left: dir * cw, behavior: 'smooth' });
    }
}
if (prevBtn && nextBtn) {
    prevBtn.addEventListener('click', () => reelStep(-1));
    nextBtn.addEventListener('click', () => reelStep(1));
}

/* ---------- contact form: opens the visitor's mail app ---------- */
const contactForm = document.getElementById('contact-form');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const name = (fd.get('name') || '').toString().trim();
        const from = (fd.get('email') || '').toString().trim();
        const msg = (fd.get('message') || '').toString().trim();
        const subject = encodeURIComponent(curLang === 'ar' ? `استفسار من البورتفوليو: ${name}` : `Portfolio inquiry from ${name}`);
        const body = encodeURIComponent(`${msg}\n\n— ${name} (${from})`);
        window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
    });
}
/* test hook: ?ff&press=1,5,8 presses keycaps (verifies press state + tooltip) */
if (fastForward) {
    const q3 = new URLSearchParams(location.search);
    const press = q3.get('press');
    if (press) {
        setTimeout(() => {
            press.split(',').forEach((n) => {
                const i = parseInt(n, 10);
                if (!Number.isNaN(i)) pressCap(i);
            });
        }, 500);
    }
}

/* test hook: ?ff&to=<sel>&dx=<screens> scrolls instantly for screenshots */
if (fastForward) {
    const q = new URLSearchParams(location.search);
    const to = q.get('to');
    if (to) {
        setTimeout(() => {
            const el = document.querySelector(to);
            if (!el) return;
            const dx = parseFloat(q.get('dx') || '0');
            window.scrollTo({ top: el.offsetTop + dx * window.innerHeight, behavior: 'auto' });
        }, 60);
    }
}

/* test hook: ?ff&only=<sel> isolates one scene at the top for screenshots */
if (fastForward) {
    const q2 = new URLSearchParams(location.search);
    const only = q2.get('only');
    if (only) {
        setTimeout(() => {
            document.querySelectorAll('.pf-root > *').forEach((el) => {
                if (!el.matches(only)) el.style.display = 'none';
            });
            const t = document.querySelector(only);
            if (t && t.classList.contains('pf-work')) {
                t.classList.add('pf-pin-off');
                t.style.height = 'auto';
                const st2 = document.createElement('style');
                st2.textContent = '.pf-work-row{flex-wrap:wrap !important;justify-content:center}';
                document.head.appendChild(st2);
            }
        }, 80);
    }
}

/* ---------- language toggle ---------- */
if (langBtn) {
    langBtn.addEventListener('click', () => setLang(curLang === 'ar' ? 'en' : 'ar'));
}
setLang(curLang);
